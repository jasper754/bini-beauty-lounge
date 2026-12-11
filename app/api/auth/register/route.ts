import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { createSessionToken, hashPassword, sessionCookie, sessionMaxAge } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit, getClientAddress, rateLimitResponse } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const limit = await consumeRateLimit("register-ip", getClientAddress(request), 5, 15 * 60 * 1000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSeconds, "registration-ip");
  } catch (error) {
    console.error("Could not enforce registration rate limit:", error);
    return NextResponse.json({ error: "Registration is temporarily unavailable.", code: "RATE_LIMIT_UNAVAILABLE" }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Request body must be a JSON object.", code: "INVALID_REQUEST" }, { status: 400 });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON.", code: "INVALID_REQUEST" }, { status: 400 });
  }

  try {
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    if (!name || !email || !password) {
      return NextResponse.json({ error: "Full name, Gmail address, and password are required.", code: "INVALID_INPUT" }, { status: 400 });
    }
    if (name.length > 120 || !/^[^\s@]+@gmail\.com$/i.test(email) || email.length > 254) {
      return NextResponse.json({ error: "Enter a valid Gmail address ending in @gmail.com.", code: "INVALID_EMAIL" }, { status: 400 });
    }
    if (password.length < 12 || password.length > 128) {
      return NextResponse.json({ error: "Password must be between 12 and 128 characters.", code: "WEAK_PASSWORD" }, { status: 400 });
    }
    const duplicate = await prisma.account.findUnique({
      where: { email },
      select: { id: true },
    });
    if (duplicate) {
      return NextResponse.json({
        error: "An account with that email already exists.",
        code: "DUPLICATE_EMAIL",
      }, { status: 409 });
    }

    try {
      const emailLimit = await consumeRateLimit("register-email", email, 3, 60 * 60 * 1000);
      if (!emailLimit.allowed) return rateLimitResponse(emailLimit.retryAfterSeconds, "registration-email");
    } catch (error) {
      console.error("Could not enforce registration email rate limit:", error);
      return NextResponse.json({ error: "Registration is temporarily unavailable.", code: "RATE_LIMIT_UNAVAILABLE" }, { status: 503 });
    }

    const passwordHash = hashPassword(password);
    const account = await prisma.$transaction(async (transaction) => {
      const existingAccount = await transaction.account.findUnique({ where: { email } });
      if (existingAccount) throw new DuplicateAccountError();

      const existingCustomer = await transaction.customer.findFirst({
        where: { email, accountId: null },
        orderBy: { id: "asc" },
      });
      let customerAccountId: number;
      if (existingCustomer) {
        const newAccount = await transaction.account.create({
          data: { email, passwordHash, role: "customer" },
        });
        customerAccountId = newAccount.id;
        await transaction.customer.update({
          where: { id: existingCustomer.id },
          data: { name, accountId: customerAccountId },
        });
      } else {
        const newAccount = await transaction.account.create({
          data: {
            email,
            passwordHash,
            role: "customer",
            customer: { create: { name, email, phone: "" } },
          },
        });
        customerAccountId = newAccount.id;
      }

      return transaction.account.findUniqueOrThrow({ where: { id: customerAccountId } });
    });

    const response = NextResponse.json({ ok: true, role: account.role }, { status: 201 });
    response.cookies.set(sessionCookie, createSessionToken(account.id), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: sessionMaxAge,
    });
    return response;
  } catch (error) {
    if (error instanceof DuplicateAccountError ||
      (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")) {
      return NextResponse.json({
        error: "An account with that email already exists.",
        code: "DUPLICATE_EMAIL",
      }, { status: 409 });
    }
    console.error("Registration failed:", error);
    return NextResponse.json({
      error: "We could not save your account right now. Please try again shortly.",
      code: "REGISTRATION_FAILED",
    }, { status: 500 });
  }
}

class DuplicateAccountError extends Error {}

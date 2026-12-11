import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSessionToken, sessionCookie, sessionMaxAge, verifyPassword } from "@/lib/auth";
import { consumeRateLimit, getClientAddress, rateLimitResponse } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const clientAddress = getClientAddress(request);
  try {
    const limit = await consumeRateLimit("login-ip", clientAddress, 10, 15 * 60 * 1000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSeconds, "login-ip");
  } catch (error) {
    console.error("Could not enforce login rate limit:", error);
    return NextResponse.json({ error: "Sign in is temporarily unavailable.", code: "RATE_LIMIT_UNAVAILABLE" }, { status: 503 });
  }

  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Request body must be a JSON object.", code: "INVALID_REQUEST" }, { status: 400 });
    }
    const data = body as Record<string, unknown>;
    const email = String(data.email ?? "").trim().toLowerCase();
    const password = String(data.password ?? "");
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }
    if (password.length > 128) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }
    let emailLimit;
    try {
      emailLimit = await consumeRateLimit("login-email", email, 8, 15 * 60 * 1000);
    } catch (error) {
      console.error("Could not enforce login email rate limit:", error);
      return NextResponse.json({ error: "Sign in is temporarily unavailable.", code: "RATE_LIMIT_UNAVAILABLE" }, { status: 503 });
    }
    if (!emailLimit.allowed) return rateLimitResponse(emailLimit.retryAfterSeconds, "login-email");

    const account = await prisma.account.findUnique({ where: { email } });
    if (!account || !verifyPassword(password, account.passwordHash)) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }
    const response = NextResponse.json({ ok: true, role: account.role });
    response.cookies.set(sessionCookie, createSessionToken(account.id), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: sessionMaxAge,
    });
    return response;
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Login failed. Please try again." }, { status: 500 });
  }
}

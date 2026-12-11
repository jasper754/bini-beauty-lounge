import crypto from "node:crypto";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSessionToken, sessionCookie, sessionMaxAge } from "@/lib/auth";
import { getPublicAppUrl } from "@/lib/app-url";

const GOOGLE_STATE_COOKIE = "bini_google_oauth_state";

type GoogleTokenResponse = {
  access_token?: string;
};

type GoogleProfile = {
  sub?: string;
  name?: string;
  email?: string;
  email_verified?: boolean;
  picture?: string;
};

type GoogleOAuthState = {
  state: string;
  codeVerifier: string;
};

function getGoogleConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be configured.");
  }
  const appUrl = getPublicAppUrl();
  return {
    clientId,
    clientSecret,
    appUrl,
    redirectUri: new URL("/api/auth/google/callback", appUrl).toString(),
  };
}

function failureRedirect(reason: string, baseUrl: URL) {
  return NextResponse.redirect(new URL(`/login?oauth=${reason}`, baseUrl));
}

function parseOAuthState(value: string | undefined): GoogleOAuthState | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "state" in parsed &&
      "codeVerifier" in parsed &&
      typeof parsed.state === "string" &&
      typeof parsed.codeVerifier === "string"
    ) {
      return { state: parsed.state, codeVerifier: parsed.codeVerifier };
    }
  } catch {
    return null;
  }
  return null;
}

async function ensureCustomer(
  transaction: Prisma.TransactionClient,
  accountId: number,
  email: string,
  name: string
) {
  const customer = await transaction.customer.findUnique({ where: { accountId } });
  if (customer) {
    await transaction.customer.update({
      where: { id: customer.id },
      data: { name, email },
    });
    return;
  }

  const unclaimedCustomer = await transaction.customer.findFirst({
    where: { email, accountId: null },
    orderBy: { id: "asc" },
  });
  if (unclaimedCustomer) {
    await transaction.customer.update({
      where: { id: unclaimedCustomer.id },
      data: { accountId, name, email },
    });
    return;
  }

  await transaction.customer.create({
    data: { accountId, name, email, phone: "" },
  });
}

class GoogleAccountConflictError extends Error {}

export async function GET(request: Request) {
  const callbackUrl = new URL(request.url);
  const clearStateCookie = (response: NextResponse) => {
    response.cookies.set(GOOGLE_STATE_COOKIE, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/auth/google/callback",
      maxAge: 0,
    });
    return response;
  };
  const stateCookie = request.headers.get("cookie")
    ?.split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${GOOGLE_STATE_COOKIE}=`))
    ?.slice(GOOGLE_STATE_COOKIE.length + 1);
  const oauthState = parseOAuthState(stateCookie);
  const state = callbackUrl.searchParams.get("state");
  const suppliedState = Buffer.from(state ?? "");
  const expectedState = Buffer.from(oauthState?.state ?? "");
  if (
    !oauthState ||
    !state ||
    suppliedState.length !== expectedState.length ||
    !crypto.timingSafeEqual(suppliedState, expectedState)
  ) {
    return clearStateCookie(failureRedirect("failed", callbackUrl));
  }

  if (callbackUrl.searchParams.has("error")) {
    return clearStateCookie(failureRedirect("cancelled", callbackUrl));
  }
  const code = callbackUrl.searchParams.get("code");
  if (!code || code.length > 2048) {
    return clearStateCookie(failureRedirect("failed", callbackUrl));
  }

  try {
    const { clientId, clientSecret, appUrl, redirectUri } = getGoogleConfig();
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
        code_verifier: oauthState.codeVerifier,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!tokenResponse.ok) {
      console.error("Google OAuth code exchange failed with HTTP", tokenResponse.status);
      return clearStateCookie(failureRedirect("failed", callbackUrl));
    }
    const tokens = await tokenResponse.json() as GoogleTokenResponse;
    if (!tokens.access_token) {
      console.error("Google OAuth token response did not contain an access token.");
      return clearStateCookie(failureRedirect("failed", callbackUrl));
    }

    const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!profileResponse.ok) {
      console.error("Google user profile request failed with HTTP", profileResponse.status);
      return clearStateCookie(failureRedirect("failed", callbackUrl));
    }
    const profile = await profileResponse.json() as GoogleProfile;
    const email = String(profile.email ?? "").trim().toLowerCase();
    const name = String(profile.name ?? "").trim();
    if (
      !profile.sub ||
      !profile.email_verified ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !name ||
      name.length > 120
    ) {
      console.error("Google returned a profile with missing or unverified account details.");
      return clearStateCookie(failureRedirect("failed", callbackUrl));
    }
    const profileImageUrl = profile.picture && URL.canParse(profile.picture) &&
      new URL(profile.picture).protocol === "https:"
      ? profile.picture.slice(0, 2048)
      : null;
    const subject = profile.sub;

    const account = await prisma.$transaction(async (transaction) => {
      const linkedIdentity = await transaction.googleIdentity.findUnique({
        where: { subject },
        include: { account: true },
      });

      if (linkedIdentity) {
        if (linkedIdentity.account.role !== "customer") throw new GoogleAccountConflictError();
        const conflictingAccount = await transaction.account.findUnique({ where: { email } });
        if (conflictingAccount && conflictingAccount.id !== linkedIdentity.accountId) {
          throw new GoogleAccountConflictError();
        }

        const updatedAccount = await transaction.account.update({
          where: { id: linkedIdentity.accountId },
          data: {
            email,
            emailVerifiedAt: linkedIdentity.account.emailVerifiedAt ?? new Date(),
            profileImageUrl: profileImageUrl ?? linkedIdentity.account.profileImageUrl,
          },
        });
        await transaction.googleIdentity.update({
          where: { id: linkedIdentity.id },
          data: { email },
        });
        await ensureCustomer(transaction, updatedAccount.id, email, name);
        return updatedAccount;
      }

      const existingAccount = await transaction.account.findUnique({ where: { email } });
      if (existingAccount) throw new GoogleAccountConflictError();

      const createdAccount = await transaction.account.create({
        data: {
          email,
          passwordHash: "",
          role: "customer",
          emailVerifiedAt: new Date(),
          profileImageUrl,
        },
      });
      await transaction.googleIdentity.create({
        data: { subject, email, accountId: createdAccount.id },
      });
      await ensureCustomer(transaction, createdAccount.id, email, name);
      return createdAccount;
    });

    const response = NextResponse.redirect(new URL("/dashboard", appUrl));
    response.cookies.set(sessionCookie, createSessionToken(account.id), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: sessionMaxAge,
    });
    return clearStateCookie(response);
  } catch (error) {
    if (
      error instanceof GoogleAccountConflictError ||
      (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
    ) {
      return clearStateCookie(failureRedirect("account_conflict", callbackUrl));
    }
    console.error("Google authentication failed:", error);
    return clearStateCookie(failureRedirect("failed", callbackUrl));
  }
}

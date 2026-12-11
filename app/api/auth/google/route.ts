import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getPublicAppUrl } from "@/lib/app-url";

const GOOGLE_STATE_COOKIE = "bini_google_oauth_state";

function getGoogleConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId || !process.env.GOOGLE_CLIENT_SECRET) {
    throw new Error("GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be configured.");
  }
  return { clientId, appUrl: getPublicAppUrl() };
}

export async function GET(request: Request) {
  try {
    const { clientId, appUrl } = getGoogleConfig();
    const state = crypto.randomBytes(32).toString("base64url");
    const codeVerifier = crypto.randomBytes(32).toString("base64url");
    const codeChallenge = crypto.createHash("sha256").update(codeVerifier).digest("base64url");
    const authorizationUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    authorizationUrl.search = new URLSearchParams({
      client_id: clientId,
      redirect_uri: new URL("/api/auth/google/callback", appUrl).toString(),
      response_type: "code",
      scope: "openid email profile",
      state,
      code_challenge: codeChallenge,
      code_challenge_method: "S256",
      prompt: "select_account",
    }).toString();

    const response = NextResponse.redirect(authorizationUrl);
    response.cookies.set(
      GOOGLE_STATE_COOKIE,
      Buffer.from(JSON.stringify({ state, codeVerifier })).toString("base64url"),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/api/auth/google/callback",
        maxAge: 10 * 60,
      }
    );
    return response;
  } catch (error) {
    console.error(
      "Google sign-in is not configured:",
      error instanceof Error ? error.message : "Unknown configuration error"
    );
    return NextResponse.redirect(new URL("/login?oauth=not_configured", request.url));
  }
}

import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";

type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
};

function getRateLimitSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is not configured");
  return secret;
}

export function getClientAddress(request: Request) {
  const cloudflareIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cloudflareIp) return cloudflareIp;
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const addresses = forwardedFor.split(",").map((address) => address.trim()).filter(Boolean);
    if (addresses.length) return addresses[addresses.length - 1];
  }
  return "unknown";
}

export async function consumeRateLimit(
  scope: string,
  identity: string,
  maxAttempts: number,
  windowMs: number
): Promise<RateLimitResult> {
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowMs);
  const key = crypto
    .createHmac("sha256", getRateLimitSecret())
    .update(`${scope}:${identity}`)
    .digest("hex");

  await prisma.authRateLimit.deleteMany({
    where: { windowStartedAt: { lt: new Date(now.getTime() - 24 * 60 * 60 * 1000) } },
  });

  const existingBucket = await prisma.authRateLimit.findUnique({ where: { key } });

  if (!existingBucket || existingBucket.windowStartedAt <= cutoff) {
    await prisma.authRateLimit.upsert({
      where: { key },
      create: { key, count: 1, windowStartedAt: now },
      update: { count: 1, windowStartedAt: now },
    });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (existingBucket.count < maxAttempts) {
    await prisma.authRateLimit.update({
      where: { key },
      data: { count: { increment: 1 } },
    });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((existingBucket.windowStartedAt.getTime() + windowMs - now.getTime()) / 1000)
  );
  return { allowed: false, retryAfterSeconds };
}

function formatCooldown(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  if (minutes === 0) return `${seconds} second${seconds === 1 ? "" : "s"}`;
  if (remainingSeconds === 0) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  return `${minutes} minute${minutes === 1 ? "" : "s"} and ${remainingSeconds} second${remainingSeconds === 1 ? "" : "s"}`;
}

export function rateLimitResponse(retryAfterSeconds: number, scope: string) {
  const retry = Math.max(1, Math.ceil(retryAfterSeconds));
  console.warn("Authentication rate limit reached.", { scope, retryAfterSeconds: retry });
  return Response.json(
    {
      error: `Too many attempts. Please try again in ${formatCooldown(retry)}.`,
      code: "RATE_LIMITED",
      retryAfterSeconds: retry,
    },
    { status: 429, headers: { "Retry-After": String(retry) } }
  );
}

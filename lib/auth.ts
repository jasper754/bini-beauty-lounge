import crypto from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE = "bini_admin_session";
const SESSION_MAX_AGE = 60 * 60 * 8;

function secret() {
  const value = process.env.ADMIN_SESSION_SECRET;
  if (!value) {
    throw new Error("ADMIN_SESSION_SECRET is not configured");
  }
  return value;
}

export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, passwordHash: string) {
  const [scheme, salt, stored] = passwordHash.split("$");
  if (scheme !== "scrypt" || !salt || !stored) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuffer = Buffer.from(stored, "hex");
  return storedBuffer.length === derived.length && crypto.timingSafeEqual(derived, storedBuffer);
}

export function createSessionToken(accountId: number) {
  const payload = Buffer.from(JSON.stringify({
    accountId,
    expiresAt: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE,
  })).toString("base64url");
  const signature = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifySessionToken(token: string) {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (
    signatureBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)
  ) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      accountId: number;
      expiresAt: number;
    };
    if (
      !Number.isInteger(data.accountId) ||
      !Number.isInteger(data.expiresAt) ||
      data.expiresAt <= Math.floor(Date.now() / 1000)
    ) return null;
    return data.accountId;
  } catch {
    return null;
  }
}

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const accountId = verifySessionToken(token);
  if (!accountId) return null;

  const account = await prisma.account.findUnique({
    where: { id: accountId },
  });
  if (!account) return null;
  return account;
}

export async function getCustomerSession() {
  const account = await getSession();
  return account?.role === "customer" ? account : null;
}

export async function getAdminSession() {
  const account = await getSession();
  return account?.role === "admin" ? account : null;
}

export const adminSessionCookie = SESSION_COOKIE;
export const sessionCookie = SESSION_COOKIE;
export const sessionMaxAge = SESSION_MAX_AGE;

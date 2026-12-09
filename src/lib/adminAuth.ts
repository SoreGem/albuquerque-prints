import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getDatabase } from "@/lib/storeDb";

const COOKIE_NAME = "albuquerque_admin";
const SESSION_DURATION_SECONDS = 60 * 60 * 12;
// Cloudflare Workers caps PBKDF2 at 100,000 iterations.
const PBKDF2_ITERATIONS = 100_000;
export const MIN_ADMIN_PASSWORD_LENGTH = 12;

function createSessionToken(secret: string, issuedAt: number) {
  const timestamp = String(issuedAt);
  const signature = createHmac("sha256", secret).update(timestamp).digest("hex");
  return `${timestamp}.${signature}`;
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function isValidSessionToken(token: string | undefined, secret: string) {
  if (!token) return false;
  const [timestamp, signature] = token.split(".");
  const issuedAt = Number(timestamp);
  const now = Math.floor(Date.now() / 1000);
  if (
    !Number.isInteger(issuedAt) ||
    issuedAt > now ||
    now - issuedAt > SESSION_DURATION_SECONDS ||
    !signature
  ) {
    return false;
  }
  return safeEqual(signature, createSessionToken(secret, issuedAt).split(".")[1]);
}

/** The password hash set through the reset flow, or null if none has been set. */
async function getStoredPasswordHash(): Promise<string | null> {
  try {
    const result = await getDatabase().execute({
      sql: "SELECT value FROM admin_settings WHERE key = 'password_hash'",
      args: [],
    });
    return result.rows[0] ? String(result.rows[0].value) : null;
  } catch (error) {
    // Database not migrated yet (run `npm run db:setup`): fall back to ADMIN_PASSWORD.
    if (error instanceof Error && /no such table/i.test(error.message)) return null;
    throw error;
  }
}

/**
 * Key that signs admin sessions. It is the stored hash after a reset, otherwise
 * ADMIN_PASSWORD, so changing the password signs out every existing session.
 */
async function getSessionSecret(): Promise<string | null> {
  return (await getStoredPasswordHash()) ?? process.env.ADMIN_PASSWORD ?? null;
}

async function pbkdf2(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return Buffer.from(bits).toString("base64");
}

async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2-sha256$${PBKDF2_ITERATIONS}$${Buffer.from(salt).toString("base64")}$${hash}`;
}

async function verifyPasswordHash(password: string, stored: string) {
  const [scheme, iterations, salt, hash] = stored.split("$");
  if (scheme !== "pbkdf2-sha256" || !iterations || !salt || !hash) return false;
  const candidate = await pbkdf2(password, new Uint8Array(Buffer.from(salt, "base64")), Number(iterations));
  return safeEqual(candidate, hash);
}

/** True when an admin password exists (in the database or ADMIN_PASSWORD). */
export async function isAdminPasswordConfigured() {
  return Boolean(await getSessionSecret());
}

/** Checks a login attempt against the reset password if one was set, else ADMIN_PASSWORD. */
export async function verifyAdminPassword(password: string): Promise<boolean> {
  const stored = await getStoredPasswordHash();
  if (stored) return verifyPasswordHash(password, stored);
  const envPassword = process.env.ADMIN_PASSWORD;
  return Boolean(envPassword) && safeEqual(password, envPassword as string);
}

/** Replaces the admin password. Existing sessions stop working. */
export async function setAdminPassword(password: string) {
  const hash = await hashPassword(password);
  await getDatabase().execute({
    sql: `
      INSERT INTO admin_settings (key, value, updated_at) VALUES ('password_hash', ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
    `,
    args: [hash, new Date().toISOString()],
  });
}

export async function createAdminSession(response: NextResponse) {
  const secret = await getSessionSecret();
  if (!secret) return response;
  const issuedAt = Math.floor(Date.now() / 1000);
  response.cookies.set(COOKIE_NAME, createSessionToken(secret, issuedAt), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
  return response;
}

export async function isAdminRequest(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) return false;
  const secret = await getSessionSecret();
  return Boolean(secret) && isValidSessionToken(token, secret as string);
}

export async function isAdminSession(): Promise<boolean> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return false;
  const secret = await getSessionSecret();
  return Boolean(secret) && isValidSessionToken(token, secret as string);
}

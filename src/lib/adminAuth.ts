import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";

const COOKIE_NAME = "albuquerque_admin";
const SESSION_DURATION_SECONDS = 60 * 60 * 12;

function createSessionToken(password: string, issuedAt: number) {
  const timestamp = String(issuedAt);
  const signature = createHmac("sha256", password).update(timestamp).digest("hex");
  return `${timestamp}.${signature}`;
}

function isValidSessionToken(token: string | undefined, password: string) {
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
  const expected = createSessionToken(password, issuedAt).split(".")[1];
  const actualBytes = Buffer.from(signature);
  const expectedBytes = Buffer.from(expected);
  return (
    actualBytes.length === expectedBytes.length &&
    timingSafeEqual(actualBytes, expectedBytes)
  );
}

export async function createAdminSession(response: NextResponse) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return response;
  const issuedAt = Math.floor(Date.now() / 1000);
  response.cookies.set(COOKIE_NAME, createSessionToken(password, issuedAt), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
  return response;
}

export async function isAdminRequest(request: NextRequest): Promise<boolean> {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return false;
  return isValidSessionToken(request.cookies.get(COOKIE_NAME)?.value, password);
}

export async function isAdminSession(): Promise<boolean> {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return false;
  const cookieStore = await cookies();
  return isValidSessionToken(cookieStore.get(COOKIE_NAME)?.value, password);
}

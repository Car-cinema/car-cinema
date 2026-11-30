import "server-only";
import bcrypt from "bcryptjs";
import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto";
import { CODE_LENGTH } from "./constants";

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

// ---- codes ----

export function generateCode() {
  return randomInt(0, 10 ** CODE_LENGTH)
    .toString()
    .padStart(CODE_LENGTH, "0");
}

function getCodeSecret() {
  const secret = process.env.CODE_SECRET;
  if (!secret) {
    throw new Error("CODE_SECRET is not set");
  }
  return secret;
}

export function hashCode(email: string, code: string) {
  return createHmac("sha256", getCodeSecret())
    .update(`${normalizeEmail(email)}:${code}`)
    .digest("hex");
}

export function isCodeValid(email: string, code: string, codeHash: string) {
  const a = Buffer.from(hashCode(email, code), "hex");
  const b = Buffer.from(codeHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

// ---- passwords ----

export function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

// ---- session tokens ----

export function generateSessionToken() {
  return randomBytes(32).toString("hex");
}

export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
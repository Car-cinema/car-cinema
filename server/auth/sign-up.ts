import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { users, verificationCodes } from "@/server/db/schema";
import { sendCodeEmail } from "@/server/email/send-code-email";
import { CODE_RESEND_COOLDOWN_MS, CODE_TTL_MS } from "./constants";
import { generateCode, hashCode, hashPassword, normalizeEmail } from "./crypto";
import { signUpSchema } from "./schemas";

type StartSignUpResult =
  | { ok: true }
  | {
      ok: false;
      status: number;
      error: "invalid_data" | "email_taken" | "too_soon" | "send_failed";
      retryAfter?: number;
    };

export async function startSignUp(input: unknown): Promise<StartSignUpResult> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 400, error: "invalid_data" };
  }

  const { name, surname, password, locale } = parsed.data;
  const email = normalizeEmail(parsed.data.email);

  // 1. email already has an account
  const [existingUser] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existingUser) {
    return { ok: false, status: 409, error: "email_taken" };
  }

  // 2. wait 60 seconds between codes
  const [pending] = await db
    .select({ createdAt: verificationCodes.createdAt })
    .from(verificationCodes)
    .where(
      and(
        eq(verificationCodes.email, email),
        eq(verificationCodes.purpose, "sign_up"),
      ),
    )
    .limit(1);

  if (pending) {
    const waitMs =
      pending.createdAt.getTime() + CODE_RESEND_COOLDOWN_MS - Date.now();
    if (waitMs > 0) {
      return {
        ok: false,
        status: 429,
        error: "too_soon",
        retryAfter: Math.ceil(waitMs / 1000),
      };
    }
  }

  // 3. save the pending sign-up (a new code replaces the old row)
  const code = generateCode();
  const values = {
    codeHash: hashCode(email, code),
    name,
    surname,
    passwordHash: await hashPassword(password),
    attempts: 0,
    expiresAt: new Date(Date.now() + CODE_TTL_MS),
    createdAt: new Date(),
  };

  await db
    .insert(verificationCodes)
    .values({ email, purpose: "sign_up", ...values })
    .onConflictDoUpdate({
      target: [verificationCodes.email, verificationCodes.purpose],
      set: values,
    });

  // 4. send the code
  try {
    await sendCodeEmail({ email, code, locale });
  } catch (error) {
    console.error(error);
    await db
      .delete(verificationCodes)
      .where(
        and(
          eq(verificationCodes.email, email),
          eq(verificationCodes.purpose, "sign_up"),
        ),
      );
    return { ok: false, status: 502, error: "send_failed" };
  }

  return { ok: true };
}

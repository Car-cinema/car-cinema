import "server-only";
import { randomUUID } from "node:crypto";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { sessions, users, verificationCodes } from "@/server/db/schema";
import { CODE_MAX_ATTEMPTS } from "./constants";
import { isCodeValid, normalizeEmail } from "./crypto";
import { verifyCodeSchema } from "./schemas";
import { newSession } from "./session";

type VerifySignUpResult =
  | { ok: true; token: string; expiresAt: Date }
  | {
      ok: false;
      status: number;
      error: "invalid_data" | "code_expired" | "invalid_code" | "email_taken";
      attemptsLeft?: number;
    };

function isUniqueViolation(error: unknown) {
  const e = error as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

export async function verifySignUp(
  input: unknown,
): Promise<VerifySignUpResult> {
  const parsed = verifyCodeSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 400, error: "invalid_data" };
  }

  const email = normalizeEmail(parsed.data.email);
  const { code } = parsed.data;

  // Count this try FIRST, in one atomic query. Then even many parallel
  // guesses can't go over the limit. No row = no code, expired, or too many tries.
  const [row] = await db
    .update(verificationCodes)
    .set({ attempts: sql`${verificationCodes.attempts} + 1` })
    .where(
      and(
        eq(verificationCodes.email, email),
        eq(verificationCodes.purpose, "sign_up"),
        lt(verificationCodes.attempts, CODE_MAX_ATTEMPTS),
        gt(verificationCodes.expiresAt, new Date()),
      ),
    )
    .returning();

  if (!row) {
    return { ok: false, status: 400, error: "code_expired" };
  }

  if (!isCodeValid(email, code, row.codeHash)) {
    return {
      ok: false,
      status: 400,
      error: "invalid_code",
      attemptsLeft: CODE_MAX_ATTEMPTS - row.attempts,
    };
  }

  if (!row.name || !row.surname || !row.passwordHash) {
    return { ok: false, status: 400, error: "code_expired" };
  }

  const userId = randomUUID();
  const session = newSession();

  try {
    // batch = all 3 steps happen together, or none of them
    await db.batch([
      db.insert(users).values({
        id: userId,
        name: row.name,
        surname: row.surname,
        email,
        passwordHash: row.passwordHash,
      }),
      db.delete(verificationCodes).where(eq(verificationCodes.id, row.id)),
      db.insert(sessions).values({
        userId,
        tokenHash: session.tokenHash,
        expiresAt: session.expiresAt,
      }),
    ]);
  } catch (error) {
    // the email got an account while the user was typing the code
    if (isUniqueViolation(error)) {
      return { ok: false, status: 409, error: "email_taken" };
    }
    throw error;
  }

  return { ok: true, token: session.token, expiresAt: session.expiresAt };
}
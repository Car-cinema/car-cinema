import "server-only";
import { and, eq, lt } from "drizzle-orm";
import { db } from "@/server/db";
import { verificationCodes } from "@/server/db/schema";
import { sendCodeEmail } from "@/server/email/send-code-email";
import { CODE_RESEND_COOLDOWN_MS, CODE_TTL_MS } from "./constants";
import { generateCode, hashCode, normalizeEmail } from "./crypto";
import { resendCodeSchema } from "./schemas";

type ResendResult =
  | { ok: true }
  | {
      ok: false;
      status: number;
      error: "invalid_data" | "no_pending" | "too_soon" | "send_failed";
      retryAfter?: number;
    };

export async function resendSignUpCode(input: unknown): Promise<ResendResult> {
  const parsed = resendCodeSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 400, error: "invalid_data" };
  }

  const email = normalizeEmail(parsed.data.email);
  const { locale } = parsed.data;

  const cutoff = new Date(Date.now() - CODE_RESEND_COOLDOWN_MS);
  const code = generateCode();

  const [updated] = await db
    .update(verificationCodes)
    .set({
      codeHash: hashCode(email, code),
      attempts: 0,
      expiresAt: new Date(Date.now() + CODE_TTL_MS),
      createdAt: new Date(),
    })
    .where(
      and(
        eq(verificationCodes.email, email),
        eq(verificationCodes.purpose, "sign_up"),
        lt(verificationCodes.createdAt, cutoff),
      ),
    )
    .returning({ id: verificationCodes.id });

  if (!updated) {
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

    if (!pending) {
      return { ok: false, status: 400, error: "no_pending" };
    }

    const waitMs =
      pending.createdAt.getTime() + CODE_RESEND_COOLDOWN_MS - Date.now();
    return {
      ok: false,
      status: 429,
      error: "too_soon",
      retryAfter: Math.max(1, Math.ceil(waitMs / 1000)),
    };
  }

  try {
    await sendCodeEmail({ email, code, locale });
  } catch (error) {
    console.error(error);
    await db
      .update(verificationCodes)
      .set({ createdAt: cutoff })
      .where(eq(verificationCodes.id, updated.id));
    return { ok: false, status: 502, error: "send_failed" };
  }

  return { ok: true };
}

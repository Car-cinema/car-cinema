"use client";
import { useRouter } from "@/i18n/navigation";
import VerifyCode from "@/components/(auth)/verify-code";
import type { VerifyResult } from "@/components/(auth)/verify-code";
import { useRequireDraft } from "@/shared/hooks/use-require-draft";
import { clearDraft, readDraft, saveUser } from "@/shared/lib/sign-up-draft";

export default function Verify() {
  const router = useRouter();
  const ready = useRequireDraft(["email"], "/sign-up/credentials", {
    markSkipped: "credentials",
  });

  const handleSubmit = async (code: string): Promise<VerifyResult> => {
    const { email } = readDraft();
    if (!email) {
      return { ok: false, error: "invalid_data" };
    }

    const res = await fetch("/api/auth/sign-up/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, code }),
    });
    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      const { name, surname } = readDraft();
      if (name && surname) {
        saveUser({ name, surname });
      }
      clearDraft();
      router.replace("/main");
      return { ok: true };
    }

    return { ok: false, error: data.error ?? "server_error" };
  };

  if (!ready) {
    return null;
  }

  return (
    <VerifyCode
      backHref="/sign-up/credentials"
      resendEndpoint="/api/auth/sign-up/resend"
      onSubmit={handleSubmit}
    />
  );
}

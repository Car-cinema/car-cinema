"use client";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { readDraft, saveDraft } from "@/shared/lib/sign-up-draft";
import { toast } from "sonner";

const COOLDOWN_MS = 60_000;

export function useResendCode(endpoint: string) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [until, setUntil] = useState(
    () => (readDraft().codeSentAt ?? 0) + COOLDOWN_MS,
  );
  const [now, setNow] = useState(() => Date.now());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seconds = Math.max(0, Math.ceil((until - now) / 1000));
  const active = seconds > 0;

  useEffect(() => {
    if (!active) {
      return;
    }
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);

  const resend = async () => {
    if (active || loading) {
      return;
    }

    const { email } = readDraft();
    if (!email) {
      router.replace("/sign-up/credentials");
      return;
    }

    setError(null);
    toast.success(t("code_resent"));
    setLoading(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, locale }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        const sentAt = Date.now();
        saveDraft({ codeSentAt: sentAt });
        setNow(sentAt);
        setUntil(sentAt + COOLDOWN_MS);
        toast.success(t("code_resent"));
        return;
      }

      if (data.error === "too_soon") {
        const start = Date.now();
        setNow(start);
        setUntil(start + (data.retryAfter ?? 60) * 1000);
      } else if (data.error === "no_pending") {
        setError(t("error_no_pending"));
      } else if (data.error === "send_failed") {
        setError(t("error_send_failed"));
      } else {
        setError(t("error_server"));
      }
    } catch {
      setError(t("error_server"));
    } finally {
      setLoading(false);
    }
  };

  return { seconds, loading, error, resend };
}

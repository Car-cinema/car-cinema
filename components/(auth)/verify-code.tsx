"use client";
import { useState } from "react";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { useTranslations } from "next-intl";
import { AuthContainer } from "@/app/layouts/auth-layout/auth-container-layout";
import { Button } from "@/shared/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/shared/ui/input-otp";
import { useResendCode } from "@/shared/hooks/use-resend-code";

export type VerifyResult = { ok: true } | { ok: false; error: string };

export default function VerifyCode({
  onSubmit,
  onButtonClick,
  resendEndpoint = "/api/auth/sign-up/resend",
  backHref,
}: {
  onSubmit?: (code: string) => Promise<VerifyResult>;
  onButtonClick?: () => void; 
  resendEndpoint?: string;
  backHref?: string;
}) {
  const t = useTranslations();
  const { seconds, loading, error, resend } = useResendCode(resendEndpoint);

  const [code, setCode] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!onSubmit) {
      onButtonClick?.();
      return;
    }

    setSubmitError(null);

    if (code.length < 4) {
      setInvalid(true);
      return;
    }

    setSubmitting(true);
    try {
      const result = await onSubmit(code);
      if (result.ok) {
        return;
      }

      if (result.error === "invalid_code" || result.error === "invalid_data") {
        setInvalid(true);
        setCode("");
      } else if (result.error === "code_expired") {
        setCode("");
        setSubmitError(t("error_code_expired"));
      } else if (result.error === "email_taken") {
        setSubmitError(t("error_email_taken"));
      } else {
        setSubmitError(t("error_server"));
      }
    } catch {
      setSubmitError(t("error_server"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthContainer
      backFallbackHref={backHref}
      title={t("enter_code")}
      buttonText={t("enter")}
      error={submitError}
      loading={submitting}
      onButtonClick={handleSubmit}
    >
      <div className="flex flex-col items-center pt-6.5 md:pt-17.5">
        <InputOTP
          maxLength={4}
          pattern={REGEXP_ONLY_DIGITS}
          value={code}
          onChange={(value) => {
            setCode(value);
            setInvalid(false);
            setSubmitError(null);
          }}
        >
          <InputOTPGroup
            className={
              invalid
                ? "[&_[data-slot=input-otp-slot]]:border-error-base"
                : undefined
            }
          >
            <InputOTPSlot index={0} aria-invalid={invalid} />
            <InputOTPSlot index={1} aria-invalid={invalid} />
            <InputOTPSlot index={2} aria-invalid={invalid} />
            <InputOTPSlot index={3} aria-invalid={invalid} />
          </InputOTPGroup>
        </InputOTP>

        <p className="pt-9 text-center text-xl font-medium leading-none tracking-normal">
          {t("code_not_received")}
        </p>
        <div className="pt-1">
          <Button
            type="button"
            variant="secondary"
            onClick={resend}
            disabled={seconds > 0 || loading}
            className="h-auto px-0 text-md font-medium leading-none tracking-normal text-screen bg-transparent hover:bg-transparent active:bg-transparent disabled:cursor-not-allowed disabled:opacity-60"
          >
            {seconds > 0 ? t("resend_in", { seconds }) : t("resend_code")}
          </Button>
        </div>

        {error && (
          <p
            role="alert"
            className="pt-3 text-center text-sm font-medium text-error-dark"
          >
            {error}
          </p>
        )}
      </div>
    </AuthContainer>
  );
}

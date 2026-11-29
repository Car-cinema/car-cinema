"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { AuthContainer } from "@/app/layouts/auth-layout/auth-container-layout";
import { PasswordFields } from "@/components/(auth)/password-fields";
import { useFormErrors } from "@/shared/hooks/use-form-errors";
import { useRequireDraft } from "@/shared/hooks/use-require-draft";
import {
  readDraft,
  readSkipped,
  saveDraft,
  setSkipped,
  subscribeSkipped,
} from "@/shared/lib/sign-up-draft";
import { isValidEmail, isValidPassword } from "@/shared/lib/validations";

type Field = "email" | "password" | "repeatPassword";

export default function Credentials() {
  const ready = useRequireDraft(["name", "surname"], "/sign-up", {
    markSkipped: "sign-up",
  });
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const { error, setError, invalid, setInvalid, clear, inputProps } =
    useFormErrors<Field>();

  const emailRef = useRef<HTMLInputElement>(null);
  const skipped = useSyncExternalStore(
    subscribeSkipped,
    () => readSkipped("credentials"),
    () => false,
  );

  useEffect(() => {
    const { email } = readDraft();
    if (emailRef.current && email) {
      emailRef.current.value = email;
    }
  }, [ready]);

  const handleFieldChange = (field: Field) => {
    if (skipped) {
      setSkipped(null);
      setInvalid({
        email: field !== "email",
        password: field !== "password",
        repeatPassword: field !== "repeatPassword",
      });
      setError(null);
    } else {
      clear(field);
    }
  };

  const handleSubmit = async (formData: FormData) => {
    setError(null);
    setSkipped(null);

    const { name, surname } = readDraft();
    if (!name || !surname) {
      router.replace("/sign-up");
      return;
    }

    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const repeatPassword = String(formData.get("repeatPassword") ?? "");

    const next = {
      email: !isValidEmail(email),
      password: !isValidPassword(password),
      repeatPassword: password !== repeatPassword,
    };
    setInvalid(next);

    if (next.email) {
      setError(t("error_email"));
      return;
    }
    if (next.password) {
      return;
    }
    if (next.repeatPassword) {
      setError(t("error_password_match"));
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/sign-up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, surname, email, password, locale }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        saveDraft({ email, codeSentAt: Date.now() });
        router.push("/sign-up/verify");
        return;
      }

      if (data.error === "email_taken") {
        setInvalid({ email: true });
        setError(t("error_email_taken"));
      } else if (data.error === "too_soon") {
        setError(t("error_too_soon", { seconds: data.retryAfter ?? 60 }));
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
  if (!ready) {
    return null;
  }

  return (
    <AuthContainer
      title={t("details")}
      buttonText={t("continue")}
      backFallbackHref="/sign-up"
      error={error}
      loading={loading}
      onButtonClick={handleSubmit}
    >
      <div className="flex flex-col gap-4 pt-6.5 pb-8 md:pt-17.5">
        <input
          ref={emailRef}
          name="email"
          type="email"
          autoComplete="email"
          placeholder={t("email")}
          {...inputProps("email")}
          aria-invalid={skipped || !!invalid.email}
          onChange={() => handleFieldChange("email")}
        />
        <PasswordFields
          passwordInvalid={skipped || !!invalid.password}
          repeatInvalid={skipped || !!invalid.repeatPassword}
          onChange={handleFieldChange}
        />
      </div>
    </AuthContainer>
  );
}

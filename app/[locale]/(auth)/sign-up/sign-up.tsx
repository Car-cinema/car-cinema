"use client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { AuthContainer } from "@/app/layouts/auth-layout/auth-container-layout";
import { useFormErrors } from "@/shared/hooks/use-form-errors";
import {
  readDraft,
  readSkipped,
  saveDraft,
  setSkipped,
  subscribeSkipped,
} from "@/shared/lib/sign-up-draft";
import { isValidName, namesMatch } from "@/shared/lib/validations";
type Field = "name" | "surname";

export default function SignUp() {
  const t = useTranslations();
  const router = useRouter();
  const { error, setError, invalid, setInvalid, clear, inputProps } =
    useFormErrors<Field>();

  const nameRef = useRef<HTMLInputElement>(null);
  const surnameRef = useRef<HTMLInputElement>(null);
  const skipped = useSyncExternalStore(
    subscribeSkipped,
    () => readSkipped("sign-up"),
    () => false,
  );

  useEffect(() => {
    const draft = readDraft();
    if (nameRef.current && draft.name) {
      nameRef.current.value = draft.name;
    }
    if (surnameRef.current && draft.surname) {
      surnameRef.current.value = draft.surname;
    }
  }, []);

  const fieldProps = (field: Field) => ({
    ...inputProps(field),
    "aria-invalid": skipped || !!invalid[field],
    onChange: () => {
      if (skipped) {
        setSkipped(null);
        setInvalid({
          name: field !== "name",
          surname: field !== "surname",
        });
        setError(null);
      } else {
        clear(field);
      }
    },
  });

  return (
    <AuthContainer
      title={t("sign_up")}
      buttonText={t("continue")}
      error={error}
      onButtonClick={(formData) => {
        setSkipped(null);

        const name = String(formData.get("name") ?? "").trim();
        const surname = String(formData.get("surname") ?? "").trim();
        const nameBad = !isValidName(name);
        const surnameBad = !isValidName(surname);
        setInvalid({ name: nameBad, surname: surnameBad });

        if (nameBad || surnameBad) {
          setError(t("error_name"));
          return;
        }
        if (!namesMatch(name, surname)) {
          setInvalid({ name: true, surname: true });
          setError(t("error_name"));
          return;
        }

        setError(null);

        const prev = readDraft();
        const same = prev.name === name && prev.surname === surname;
        saveDraft({ name, surname, email: same ? prev.email : undefined });

        router.push("/sign-up/credentials");
      }}
    >
      <div className="flex flex-col gap-4 pt-6.5 pb-8 md:pt-17.5">
        <input
          ref={nameRef}
          name="name"
          type="text"
          maxLength={50}
          autoComplete="given-name"
          placeholder={t("name")}
          {...fieldProps("name")}
        />
        <input
          ref={surnameRef}
          name="surname"
          type="text"
          maxLength={50}
          autoComplete="family-name"
          placeholder={t("surname")}
          {...fieldProps("surname")}
        />
      </div>
    </AuthContainer>
  );
}

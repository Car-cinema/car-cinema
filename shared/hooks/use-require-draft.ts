"use client";
import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "@/i18n/navigation";
import { readDraft, setSkipped } from "@/shared/lib/sign-up-draft";
import type { SkippedPage } from "@/shared/lib/sign-up-draft";

type Field = "name" | "surname" | "email";

const subscribe = () => () => {};

export function useRequireDraft(
  fields: Field[],
  redirectTo: string,
  options?: { markSkipped?: SkippedPage },
) {
  const router = useRouter();
  const key = fields.join(",");
  const markSkipped = options?.markSkipped;

  const hasAll = () => {
    const draft = readDraft();
    return key.split(",").every((field) => !!draft[field as Field]);
  };

  const ready = useSyncExternalStore(subscribe, hasAll, () => false);

  useEffect(() => {
    if (!hasAll()) {
      if (markSkipped) {
        setSkipped(markSkipped);
      }
      router.replace(redirectTo);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, redirectTo, markSkipped, router]);

  return ready;
}

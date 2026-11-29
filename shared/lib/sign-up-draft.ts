const KEY = "sign-up-draft";
const SKIPPED_KEY = "sign-up-skipped";
const USER_KEY = "current-user";

type Draft = {
  name?: string;
  surname?: string;
  email?: string;
  codeSentAt?: number;
};
export type SkippedPage = "sign-up" | "credentials";

export function readDraft(): Draft {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

export function saveDraft(patch: Draft) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...readDraft(), ...patch }));
  } catch {}
}

export function clearDraft() {
  try {
    sessionStorage.removeItem(KEY);
    sessionStorage.removeItem(SKIPPED_KEY);
  } catch {}
}

const listeners = new Set<() => void>();

export function subscribeSkipped(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function readSkipped(page: SkippedPage) {
  try {
    return sessionStorage.getItem(SKIPPED_KEY) === page;
  } catch {
    return false;
  }
}

export function setSkipped(page: SkippedPage | null) {
  try {
    if (page) {
      sessionStorage.setItem(SKIPPED_KEY, page);
    } else sessionStorage.removeItem(SKIPPED_KEY);
  } catch {}
  listeners.forEach((listener) => listener());
}

export function saveUser(user: { name: string; surname: string }) {
  try {
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {}
}
export function readUserRaw() {
  try {
    return sessionStorage.getItem(USER_KEY);
  } catch {
    return null;
  }
}

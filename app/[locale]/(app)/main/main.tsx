"use client";
import { useSyncExternalStore } from "react";
import { readUserRaw } from "@/shared/lib/sign-up-draft";

const subscribe = () => () => {};

export default function Main() {
  const raw = useSyncExternalStore(subscribe, readUserRaw, () => null);

  let fullName = "";
  try {
    const user = raw ? JSON.parse(raw) : null;
    if (user) {
      fullName = `${user.name} ${user.surname}`;
    }
  } catch {}

  return <>user: {fullName}</>;
}

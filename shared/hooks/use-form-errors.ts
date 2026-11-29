"use client";
import { useState } from "react";

export const invalidInputClass =
  "aria-invalid:ring-2 aria-invalid:ring-error-base";

export function useFormErrors<F extends string>() {
  const [error, setError] = useState<string | null>(null);
  const [invalid, setInvalid] = useState<Partial<Record<F, boolean>>>({});

  // the user types in a field: its red line and the text go away
  const clear = (field: F) => {
    setInvalid((prev) => (prev[field] ? { ...prev, [field]: false } : prev));
    setError(null);
  };

  // props for a simple input: red line + clear on typing
  const inputProps = (field: F) => ({
    className: invalidInputClass,
    "aria-invalid": !!invalid[field],
    onChange: () => clear(field),
  });

  return { error, setError, invalid, setInvalid, clear, inputProps };
}

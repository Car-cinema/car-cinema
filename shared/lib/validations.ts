export const NAME_MIN = 2;
export const NAME_MAX = 50;

const GEORGIAN = /^\p{Script=Georgian}+(?:[\s'’-]+\p{Script=Georgian}+)*$/u;
const LATIN = /^\p{Script=Latin}+(?:[\s'’-]+\p{Script=Latin}+)*$/u;

export function nameScript(value: string): "ka" | "en" | null {
  const v = value.trim();
  if (GEORGIAN.test(v)) return "ka";
  if (LATIN.test(v)) return "en";
  return null;
}

export function isValidName(value: string) {
  const v = value.trim();
  return (
    v.length >= NAME_MIN && v.length <= NAME_MAX && nameScript(v) !== null
  );
}

export function namesMatch(name: string, surname: string) {
  const a = nameScript(name);
  return a !== null && a === nameScript(surname);
}

export function isValidPassword(value: string) {
  return value.length >= 8 && /[A-Z]/.test(value) && /[0-9]/.test(value);
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}
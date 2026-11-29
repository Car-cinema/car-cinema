import { handleJson } from "@/server/api/handle-json";
import { setSessionCookie } from "@/server/auth/session";
import { verifySignUp } from "@/server/auth/verify-sign-up";

export function POST(request: Request) {
  return handleJson(request, verifySignUp, (result) =>
    setSessionCookie(result.token, result.expiresAt),
  );
}
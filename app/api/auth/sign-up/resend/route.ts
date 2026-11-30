import { handleJson } from "@/server/api/handle-json";
import { resendSignUpCode } from "@/server/auth/resend-sign-up";

export function POST(request: Request) {
  return handleJson(request, resendSignUpCode);
}
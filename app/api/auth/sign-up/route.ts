import { handleJson } from "@/server/api/handle-json";
import { startSignUp } from "@/server/auth/sign-up";

export function POST(request: Request) {
  return handleJson(request, startSignUp);
}

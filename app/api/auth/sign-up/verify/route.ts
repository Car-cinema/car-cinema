import { NextResponse } from "next/server";
import { setSessionCookie } from "@/server/auth/session";
import { verifySignUp } from "@/server/auth/verify-sign-up";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_data" }, { status: 400 });
  }

  try {
    const result = await verifySignUp(body);

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, attemptsLeft: result.attemptsLeft },
        { status: result.status },
      );
    }

    await setSessionCookie(result.token, result.expiresAt);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
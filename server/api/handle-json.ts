import "server-only";
import { NextResponse } from "next/server";

type Failure = {
  ok: false;
  status: number;
  error: string;
  retryAfter?: number;
  attemptsLeft?: number;
};

export async function handleJson<R extends { ok: boolean }>(
  request: Request,
  run: (body: unknown) => Promise<R>,
  onSuccess?: (result: Extract<R, { ok: true }>) => void | Promise<void>,
) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_data" }, { status: 400 });
  }

  try {
    const result = await run(body);

    if (!result.ok) {
      const failure = result as unknown as Failure;
      return NextResponse.json(
        {
          error: failure.error,
          retryAfter: failure.retryAfter,
          attemptsLeft: failure.attemptsLeft,
        },
        { status: failure.status },
      );
    }

    await onSuccess?.(result as Extract<R, { ok: true }>);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
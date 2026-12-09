// API controller for POST /api/forgot-password and POST /api/reset-password (Week 11):
// reads the body, calls PasswordResetService, answers JSON. Never returns a token, a hash
// or a password. The request is logged by withLogger (path only, never the body).
import { NextResponse } from "next/server";
import { BodyParseError, parseBody } from "@/lib/parseBody";
import * as PasswordResetService from "@/services/PasswordResetService";
import { consume, ipEmailKey, tooManyResponse } from "@/lib/rateLimit";

async function body(request: Request): Promise<Record<string, unknown> | Response> {
  try {
    return await parseBody(request);
  } catch (err) {
    if (err instanceof BodyParseError) return NextResponse.json({ error: err.message }, { status: err.status });
    throw err;
  }
}

// POST /api/forgot-password → 200 (always the same message) | 400 (email missing or malformed) | 415
// | 429 (Week 11, ddd.md Rate limiting: 5 requests for this IP and email in 15 minutes)
export async function forgot(request: Request) {
  const input = await body(request);
  if (input instanceof Response) return input;
  const wait = consume("forgot", ipEmailKey(request.headers, input.email));
  if (wait > 0) return tooManyResponse(wait);
  const result = PasswordResetService.requestReset(input);
  if (result.code === "invalid") return NextResponse.json({ error: result.error, field: result.field }, { status: 400 });
  return NextResponse.json({ message: result.message });
}

// POST /api/reset-password → 200 | 400 (token wrong, expired or used; password rules) | 415
export async function reset(request: Request) {
  const input = await body(request);
  if (input instanceof Response) return input;
  const result = await PasswordResetService.resetPassword(input);
  if (result.code === "done") return NextResponse.json({ message: result.message });
  if (result.code === "token") return NextResponse.json({ error: result.error, field: "token" }, { status: 400 });
  const first = result.errors[0];
  return NextResponse.json({ error: first.message, field: first.field }, { status: 400 });
}

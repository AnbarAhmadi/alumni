// API controller for POST /api/mail/test (Week 11): reads the body, calls MailService and
// answers JSON. It never imports a provider and never returns a setting's value.
import { NextResponse } from "next/server";
import { BodyParseError, parseBody } from "@/lib/parseBody";
import * as MailService from "@/services/MailService";

// POST /api/mail/test → 200 | 400 | 415 | 502 (Mailtrap refused or can't be reached) | 503 (not set up)
export async function sendTest(request: Request, sentBy: string) {
  let body: Record<string, unknown>;
  try {
    body = await parseBody(request);
  } catch (err) {
    if (err instanceof BodyParseError) return NextResponse.json({ error: err.message }, { status: err.status });
    throw err;
  }

  const result = await MailService.sendTestMail(body, sentBy);
  if (result.code === "sent") return NextResponse.json({ sent: true, to: result.to, messageIds: result.messageIds });
  if (result.code === "invalid") return NextResponse.json({ error: result.error, field: result.field }, { status: 400 });
  if (result.code === "notConfigured") return NextResponse.json({ error: result.error, missing: result.missing }, { status: 503 });
  return NextResponse.json({ error: result.error }, { status: 502 });
}

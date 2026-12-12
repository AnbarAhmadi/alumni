// Mail service (Week 11): the app logic for sending mail. The controllers and other services
// call this, never a provider. It checks the input and the settings, builds the mail
// (services/mailTemplates.ts), picks the sender and calls the provider. Switching to
// another mail company changes only the provider line below.
//
// It never throws for a mail problem: it returns { ok: false, code, ... }, so a missing
// setting or a refused mail can't crash a page or a request. Failures are logged on the
// server with their details (lib/withLogger.ts logServerError); the client gets a short message.
// A mail's text (which may hold a reset link) is never logged.
import { nullCharMessage } from "@/lib/nullChar";
import { logServerError } from "@/lib/withLogger";
import { MailProviderError, type MailProvider } from "@/providers/MailProvider";
import { MailtrapProvider } from "@/providers/MailtrapProvider";
import { renderMail, type MailContent } from "./mailTemplates";

const provider: MailProvider = MailtrapProvider;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SUBJECT_MAX = 150;
const MESSAGE_MAX = 5000;

export const NOT_CONFIGURED = "Mail isn't set up yet.";
export const SEND_FAILED = "The mail could not be sent. Try again later.";

export type MailResult =
  | { ok: true; code: "sent"; to: string; messageIds: string[] }
  | { ok: false; code: "invalid"; error: string; field: "to" | "subject" | "message" }
  | { ok: false; code: "notConfigured"; error: string; missing: string[] }
  | { ok: false; code: "failed"; error: string };

function appSettings() {
  return { from: process.env.MAIL_FROM?.trim() ?? "", appUrl: process.env.APP_URL?.trim().replace(/\/+$/, "") ?? "" };
}

// The names of every missing or invalid mail setting (never their values). Empty: mail is set up.
export function missingSettings(): string[] {
  const { from, appUrl } = appSettings();
  const missing = provider.missingSettings();
  if (!EMAIL.test(from)) missing.push("MAIL_FROM");
  if (!/^https?:\/\/\S+$/.test(appUrl)) missing.push("APP_URL");
  return missing;
}

export function isConfigured(): boolean {
  return missingSettings().length === 0;
}

// The site's address (APP_URL, no trailing slash) for links in mails; empty if not set.
export function appUrl(): string {
  return appSettings().appUrl;
}

// Sends one mail: checks the settings, renders it, calls the provider, logs a failure.
// `what` names the mail in the log ("welcome mail"), never its content.
async function deliver(what: string, to: string, subject: string, content: Omit<MailContent, "appUrl">): Promise<MailResult> {
  const missing = missingSettings();
  if (missing.length > 0) {
    console.warn(`MailService: ${what} not sent, mail isn't set up (missing or invalid in .env: ${missing.join(", ")})`);
    return { ok: false, code: "notConfigured", error: NOT_CONFIGURED, missing };
  }

  const { from, appUrl } = appSettings();
  const { text, html } = renderMail({ ...content, appUrl });
  try {
    const { messageIds } = await provider.send({ from: { email: from, name: "Alumnest" }, to: { email: to }, subject, text, html });
    return { ok: true, code: "sent", to, messageIds };
  } catch (err) {
    const details = err instanceof MailProviderError ? err.details : err instanceof Error ? (err.stack ?? err.message) : String(err);
    await logServerError(`MailService (${what})`, err instanceof Error ? err.message : String(err), details);
    return { ok: false, code: "failed", error: SEND_FAILED };
  }
}

type TestMailInput = { to?: unknown; subject?: unknown; message?: unknown };

function check(input: TestMailInput) {
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  for (const field of ["to", "subject", "message"] as const) {
    if (text(input[field]).includes("\u0000")) return { error: nullCharMessage(field), field };
  }
  const to = text(input.to);
  const subject = text(input.subject);
  const message = text(input.message);
  if (!to) return { error: '"to" is required.', field: "to" as const };
  if (!EMAIL.test(to)) return { error: '"to" must be a valid email address.', field: "to" as const };
  if (!subject) return { error: '"subject" is required.', field: "subject" as const };
  if ([...subject].length > SUBJECT_MAX) return { error: `"subject" must be at most ${SUBJECT_MAX} characters.`, field: "subject" as const };
  if (!message) return { error: '"message" is required.', field: "message" as const };
  if ([...message].length > MESSAGE_MAX) return { error: `"message" must be at most ${MESSAGE_MAX} characters.`, field: "message" as const };
  return { to, subject, message };
}

// The admin's test mail (/admin/mail and POST /api/mail/test). sentBy is the admin's name.
export async function sendTestMail(input: TestMailInput, sentBy: string): Promise<MailResult> {
  const checked = check(input);
  if ("error" in checked) return { ok: false, code: "invalid", error: checked.error, field: checked.field };
  return deliver("test mail", checked.to, checked.subject, {
    heading: checked.subject,
    paragraphs: [checked.message],
    note: `A test mail sent by ${sentBy} from the Alumnest admin panel.`,
  });
}

// Week 11: after a successful registration. A failure is only logged; registration never depends on it.
export async function sendWelcomeMail(user: { fullName: string; email: string }): Promise<MailResult> {
  return deliver("welcome mail", user.email, "Welcome to Alumnest", {
    heading: `Welcome, ${user.fullName}`,
    paragraphs: [
      "Your Alumnest account is ready. You can now find graduates, browse job postings and keep your profile up to date.",
      "Log in with this email address and the password you chose.",
    ],
    note: "You get this mail because this address was used to register on Alumnest.",
  });
}

// Week 11: the reset link (valid 1 hour). The link holds the token, so it is never logged.
export async function sendPasswordResetMail(user: { fullName: string; email: string }, link: string): Promise<MailResult> {
  return deliver("password reset mail", user.email, "Reset your Alumnest password", {
    heading: "Reset your password",
    paragraphs: [`Hello ${user.fullName},`, "Someone asked to reset the password of your Alumnest account. Open this link to choose a new one. It works once, for 1 hour:"],
    link: { href: link, label: "Choose a new password" },
    note: "If you didn't ask for this, ignore this mail: your password stays the same.",
  });
}

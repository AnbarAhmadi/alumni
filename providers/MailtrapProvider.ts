// Mailtrap provider (Week 11): sends through Mailtrap's Email Sandbox API with a plain
// HTTPS request (fetch). The only file that knows Mailtrap's URL, headers and body shape.
// Endpoint (from Mailtrap's official Node SDK): POST https://sandbox.api.mailtrap.io/api/send/<inbox id>
// with "Authorization: Bearer <token>". The sandbox catches every mail; nothing reaches a real inbox.
//
// Settings are read on every send, not at start-up, so the app runs without them.
// The token is only ever put in the Authorization header: never in an error, a log or an answer.
import { MailProviderError, type MailMessage, type MailProvider, type MailSendResult } from "./MailProvider";

const SANDBOX_URL = "https://sandbox.api.mailtrap.io/api/send";
const TIMEOUT_MS = 10_000;

function settings() {
  return {
    token: process.env.MAILTRAP_API_TOKEN?.trim() ?? "",
    inboxId: process.env.MAILTRAP_INBOX_ID?.trim() ?? "",
  };
}

// Mailtrap answers { success: true, message_ids: [...] } or { errors: [...] } / { error: "..." }.
type MailtrapAnswer = { success?: boolean; message_ids?: string[]; errors?: unknown; error?: unknown };

export const MailtrapProvider: MailProvider = {
  missingSettings() {
    const { token, inboxId } = settings();
    const missing: string[] = [];
    if (!token) missing.push("MAILTRAP_API_TOKEN");
    if (!/^\d+$/.test(inboxId)) missing.push("MAILTRAP_INBOX_ID");
    return missing;
  },

  async send(message: MailMessage): Promise<MailSendResult> {
    const { token, inboxId } = settings();
    let response: Response;
    try {
      response = await fetch(`${SANDBOX_URL}/${inboxId}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          from: message.from,
          to: [message.to],
          subject: message.subject,
          text: message.text,
          html: message.html,
          category: "Homecoming test",
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      const reason = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
      throw new MailProviderError("Mailtrap could not be reached.", `Mailtrap request failed: ${reason}`);
    }

    const body = (await response.json().catch(() => ({}))) as MailtrapAnswer;
    if (!response.ok || body.success === false) {
      const errorText = JSON.stringify(body.errors ?? body.error ?? body);
      throw new MailProviderError("Mailtrap refused the mail.", `Mailtrap answered ${response.status}: ${errorText}`);
    }
    return { messageIds: body.message_ids ?? [] };
  },
};

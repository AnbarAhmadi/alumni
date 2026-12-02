// The mail provider interface (Week 11). A provider is the ONLY code that talks to an
// outside mail company. MailService calls it through this interface, so switching to
// another company means writing one new file in providers/ with the same send().

export type MailAddress = { email: string; name?: string };

export type MailMessage = {
  from: MailAddress;
  to: MailAddress;
  subject: string;
  text: string; // the plain-text part
  html: string; // the HTML part (inline styles only)
};

export type MailSendResult = { messageIds: string[] };

export interface MailProvider {
  // The names of this provider's own settings that are missing or invalid (names only, never values).
  missingSettings(): string[];
  send(message: MailMessage): Promise<MailSendResult>;
}

// The company refused the mail or couldn't be reached. `details` is for the server log only
// (status code and the company's error text); it never contains the API token.
export class MailProviderError extends Error {
  constructor(
    message: string,
    readonly details: string,
  ) {
    super(message);
    this.name = "MailProviderError";
  }
}

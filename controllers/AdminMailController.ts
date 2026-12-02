// Web controller for /admin/mail (Week 11): reads the form, calls MailService and turns
// the result into what the form shows. It never imports a provider.
import * as MailService from "@/services/MailService";

export type MailFormState = {
  sent?: string; // the success sentence
  error?: string; // a field's rule (shown under the field) or a sentence for the whole form
  field?: string;
  values?: Record<string, string>; // what was typed, so it isn't lost on an error
};

// The names of the missing mail settings, for the notice at the top of the page.
export function missingSettings(): string[] {
  return MailService.missingSettings();
}

export async function sendTest(formData: FormData, sentBy: string): Promise<MailFormState> {
  const values = Object.fromEntries(["to", "subject", "message"].map((name) => [name, String(formData.get(name) ?? "")]));
  const result = await MailService.sendTestMail(values, sentBy);

  if (result.code === "sent") return { sent: `Test mail sent to ${result.to}. Open your Mailtrap sandbox to read it.` };
  if (result.code === "invalid") return { error: result.error, field: result.field, values };
  if (result.code === "notConfigured") {
    return { error: "Mail isn't set up yet. Ask the developer to fill in the mail settings in .env.", values };
  }
  return { error: result.error, values };
}

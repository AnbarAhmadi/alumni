"use client";

import { useActionState, useId } from "react";
import type { MailFormState } from "@/controllers/AdminMailController";
import { friendlyError } from "./friendlyError";

type Props = {
  action: (state: MailFormState, formData: FormData) => Promise<MailFormState>;
  defaultTo: string; // the admin's own email
};

const FIELDS = [
  { name: "to", label: "Recipient", type: "email", multiline: false },
  { name: "subject", label: "Subject", type: "text", multiline: false },
  { name: "message", label: "Message", type: "text", multiline: true },
] as const;

const ERROR_LABELS = { to: "Recipient", subject: "Subject", message: "Message" };
const DEFAULTS = { subject: "Homecoming test mail", message: "Hello! This is a test mail from Homecoming." };

// The test mail form of /admin/mail (Week 11): labels above the fields, an error under its
// field, and the result (sent, or a short reason) under the form.
export default function MailTestForm({ action, defaultTo }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const formId = useId();
  const error = state.error && friendlyError(state.error, ERROR_LABELS);
  const defaults: Record<string, string> = { to: defaultTo, ...DEFAULTS };

  return (
    <form action={formAction} className="form">
      {FIELDS.map((field) => {
        const invalid = state.field === field.name;
        const inputId = `${formId}-${field.name}`;
        const errorId = `${inputId}-error`;
        const common = {
          id: inputId,
          name: field.name,
          defaultValue: state.values?.[field.name] ?? defaults[field.name],
          required: true,
          "aria-invalid": invalid || undefined,
          "aria-describedby": invalid ? errorId : undefined,
        };
        return (
          <div key={field.name} className={invalid ? "field invalid" : "field"}>
            <label htmlFor={inputId}>{field.label}</label>
            {field.multiline ? <textarea {...common} rows={6} /> : <input {...common} type={field.type} />}
            {invalid && (
              <p id={errorId} className="form-error" role="alert">
                {error}
              </p>
            )}
          </div>
        );
      })}

      <button type="submit" className="button primary" disabled={pending}>
        {pending ? "Sending…" : "Send test mail"}
      </button>

      {error && !state.field && (
        <p className="notice notice-blocked" role="alert">
          {error}
        </p>
      )}
      {state.sent && (
        <p className="notice" role="status">
          {state.sent}
        </p>
      )}
    </form>
  );
}

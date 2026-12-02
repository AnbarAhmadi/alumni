"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import type { ResetFormState } from "@/controllers/PasswordResetController";
import { Field } from "./MeForms";

type Action = (state: ResetFormState, formData: FormData) => Promise<ResetFormState>;

// /forgot-password (Week 11): one email field. After a valid request it always shows the
// same neutral line, whether or not the email has an account.
export function ForgotPasswordForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, {});
  const formId = useId();
  if (state.done) {
    return (
      <div className="stack">
        <p className="notice" role="status">{state.done}</p>
        <p className="meta">The link works once, for 1 hour. Check your inbox (and the spam folder).</p>
        <p><Link href="/login" className="text-link">Back to Log in</Link></p>
      </div>
    );
  }
  return (
    <form action={formAction} className="form" noValidate>
      <Field state={state} formId={formId} name="email" label="Email" type="email" autoComplete="email" defaultValue={state.values?.email} />
      <button type="submit" className="button primary" disabled={pending}>
        {pending ? "Sending…" : "Send me a link"}
      </button>
    </form>
  );
}

type ResetProps = { action: Action; token: string; tokenMessages: Record<string, string> };

// /reset-password (Week 11): new password and confirm. The token travels in a hidden field.
export function ResetPasswordForm({ action, token, tokenMessages }: ResetProps) {
  const [state, formAction, pending] = useActionState(action, {});
  const formId = useId();
  if (state.done) {
    return (
      <div className="stack">
        <p className="notice" role="status">{state.done}</p>
        <p><Link href="/login" className="button primary">Log in</Link></p>
      </div>
    );
  }
  if (state.tokenProblem) {
    return (
      <div className="stack">
        <p className="notice notice-blocked" role="alert">{tokenMessages[state.tokenProblem]}</p>
        <p><Link href="/forgot-password" className="text-link">Ask for a new link</Link></p>
      </div>
    );
  }
  return (
    <form action={formAction} className="form" noValidate>
      <input type="hidden" name="token" value={token} />
      <Field state={state} formId={formId} name="password" label="New password" type="password" autoComplete="new-password" hint="At least 8 characters." />
      <Field state={state} formId={formId} name="confirmPassword" label="Confirm new password" type="password" autoComplete="new-password" />
      <button type="submit" className="button primary" disabled={pending}>
        {pending ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}

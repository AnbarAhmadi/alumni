import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import * as PasswordResetController from "@/controllers/PasswordResetController";
import { ResetPasswordForm } from "@/components/PasswordResetForms";
import { resetPasswordAction } from "./actions";

export const metadata: Metadata = {
  title: "Choose a new password | Homecoming",
  referrer: "no-referrer", // the URL holds the token: never send it to another site
};

// GET /reset-password?token=... (Week 11): the link from the reset mail. Public (lib/access.ts):
// the token is the check. A wrong, expired or used token shows why, with a link to ask again.
// Rules: ddd.md, Password reset.
export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  await connection();
  const { token } = await searchParams;
  const problem = await PasswordResetController.checkToken(token);

  return (
    <div className="stack reading">
      <section aria-labelledby="reset-title">
        <h1 id="reset-title">Choose a new password</h1>
        <p className="meta">After this, every device that is logged in to your account is logged out.</p>
        <div className="card">
          {problem ? (
            <div className="stack">
              <p className="notice notice-blocked" role="alert">{PasswordResetController.TOKEN_MESSAGES[problem]}</p>
              <p><Link href="/forgot-password" className="text-link">Ask for a new link</Link></p>
            </div>
          ) : (
            <ResetPasswordForm
              action={resetPasswordAction}
              token={token as string}
              tokenMessages={PasswordResetController.TOKEN_MESSAGES}
            />
          )}
        </div>
      </section>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/PasswordResetForms";
import { forgotPasswordAction } from "./actions";

export const metadata: Metadata = {
  title: "Forgot your password? | Homecoming",
};

// GET /forgot-password (Week 11): ask for a reset link. Public (lib/access.ts).
// Rules: ddd.md, Password reset.
export default function ForgotPasswordPage() {
  return (
    <div className="stack reading">
      <section aria-labelledby="forgot-title">
        <h1 id="forgot-title">Forgot your password?</h1>
        <p className="meta">Enter the email of your account. We will send you a link to choose a new password.</p>
        <div className="card">
          <ForgotPasswordForm action={forgotPasswordAction} />
        </div>
        <p className="page-back">
          Remembered it? <Link href="/login" className="text-link">Log in</Link>
        </p>
      </section>
    </div>
  );
}

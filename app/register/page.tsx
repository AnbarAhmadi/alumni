import type { Metadata } from "next";
import { connection } from "next/server";
import GoogleLoginButton from "@/components/GoogleLoginButton";
import RegisterForm from "@/components/RegisterForm";
import * as GoogleAuthController from "@/controllers/GoogleAuthController";
import { registerAction } from "./actions";

export const metadata: Metadata = {
  title: "Register | Homecoming",
};

// GET /register (Week 10): the register form. It posts back to this page (registerAction),
// and a new account goes to its own page, /users/:id. Rules: ddd.md, Register rules.
// Week 11: or "Log in with Google" (a new person then completes their profile).
export default async function RegisterPage() {
  await connection(); // read the Google settings per request, not once at build time
  return (
    <div className="stack reading">
      <section aria-labelledby="register-title">
        <h1 id="register-title">Create an account</h1>
        <p className="meta">For graduates and current students of the department.</p>
        <div className="card">
          <RegisterForm action={registerAction} />
          <GoogleLoginButton configured={GoogleAuthController.isConfigured()} />
        </div>
      </section>
    </div>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import RegisterForm from "@/components/RegisterForm";
import * as GoogleAuthController from "@/controllers/GoogleAuthController";
import { cancelGoogleAction, completeGoogleAction } from "./actions";

export const metadata: Metadata = {
  title: "Complete your profile | Homecoming",
};

// GET /login/google/complete (Week 11, ddd.md Login with Google): the last step for a person
// who logged in with Google for the first time. The Google details wait in a signed cookie
// (15 minutes), never in the URL; without it (expired, or opened directly) back to /login.
export default async function GoogleCompletePage() {
  const pending = await GoogleAuthController.pendingProfile();
  if (!pending) redirect("/login?google=expired");

  return (
    <div className="stack reading">
      <section aria-labelledby="complete-title">
        <h1 id="complete-title">Complete your profile</h1>
        <p className="meta">One more step to create your Homecoming account with Google.</p>
        <div className="card">
          <RegisterForm
            action={completeGoogleAction}
            cancelAction={cancelGoogleAction}
            google={{ email: pending.email, fullName: pending.name }}
          />
        </div>
      </section>
    </div>
  );
}

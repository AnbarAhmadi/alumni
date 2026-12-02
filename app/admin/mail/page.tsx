import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import * as AdminMailController from "@/controllers/AdminMailController";
import AdminNotices from "@/components/AdminNotices";
import MailTestForm from "@/components/MailTestForm";
import { guardPage } from "@/lib/guard";
import { adminSendTestMailAction } from "./actions";

export const metadata: Metadata = {
  title: "Mail | Admin | Homecoming",
};

// GET /admin/mail (Week 11): send a test mail through MailService (Mailtrap's sandbox).
// Admin only (lib/access.ts). Shows which settings are missing (names only, never values).
export default async function AdminMailPage() {
  await connection();
  const admin = await guardPage("page /admin/mail", "/admin/mail");
  const missing = AdminMailController.missingSettings();

  return (
    <div className="stack">
      <section aria-labelledby="admin-mail-title">
        <p className="page-back">
          <Link href="/admin" className="text-link">
            <span aria-hidden="true">← </span>Admin
          </Link>
        </p>
        <h1 id="admin-mail-title">Mail</h1>
        <p className="meta">Send a test mail. It lands in the Mailtrap sandbox, never in a real inbox.</p>
        <AdminNotices
          blocked={
            missing.length > 0
              ? `Mail isn't set up yet. Missing or invalid in .env: ${missing.join(", ")}.`
              : undefined
          }
        />
      </section>

      <section className="card" aria-labelledby="mail-test-title">
        <h2 id="mail-test-title" className="section-title">Send a test mail</h2>
        <MailTestForm action={adminSendTestMailAction} defaultTo={admin!.email} />
      </section>
    </div>
  );
}

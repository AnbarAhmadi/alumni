import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getTranslations } from "next-intl/server";
import * as AnnouncementController from "@/controllers/AnnouncementController";
import AnnouncementForm from "@/components/AnnouncementForm";
import { guardPage } from "@/lib/guard";
import { updateAnnouncementAction } from "../../actions";

// The tab title: "Edit announcement | Alumnest", or the 404 title if there is no such record.
export async function generateMetadata({ params }: PageProps<"/announcements/[id]/edit">): Promise<Metadata> {
  const t = await getTranslations("announcements");
  const { ok } = await AnnouncementController.show((await params).id);
  return { title: ok ? t("editPageTitle") : t("notFoundTitle") };
}

// GET /announcements/[id]/edit: the edit form (Update). It posts back to this page.
export default async function EditAnnouncementPage({ params }: PageProps<"/announcements/[id]/edit">) {
  await connection();
  const { id } = await params;
  // Access (lib/access.ts): admin only.
  await guardPage("page /announcements/[id]/edit", `/announcements/${id}/edit`);
  const { ok, data: announcement } = await AnnouncementController.show(id);
  if (!ok) notFound();
  const t = await getTranslations("announcements");

  return (
    <section className="reading" aria-labelledby="edit-announcement-title">
      <p className="page-back">
        <Link href={`/announcements/${announcement.id}`} className="text-link">
          <span aria-hidden="true">← </span>{t("backToAnnouncement")}
        </Link>
      </p>
      <h1 id="edit-announcement-title">{t("editTitle")}</h1>
      <p className="meta">{t("editHint")}</p>
      <AnnouncementForm
        action={updateAnnouncementAction.bind(null, announcement.id)}
        announcement={announcement}
        submitLabel={t("saveChanges")}
      />
    </section>
  );
}

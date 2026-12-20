import { getTranslations } from "next-intl/server";
import type { Announcement } from "@/models/Announcement";

// The Intl locale for the current site language: "en-GB" (e.g. "7 Oct 2026") or "tr-TR" ("7 Eki 2026").
export function dateLocale(locale: string) {
  return locale === "tr" ? "tr-TR" : "en-GB";
}

// createdAt is stored as an ISO string; show it as e.g. "7 Oct 2026, 11:15" (Istanbul time).
export function formatDate(iso: string, locale = "en") {
  return new Date(iso).toLocaleString(dateLocale(locale), {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Istanbul",
  });
}

// The day only, e.g. "7 Oct 2026" (Istanbul time), for the date badge in the list.
export function formatDay(iso: string, locale = "en") {
  return new Date(iso).toLocaleDateString(dateLocale(locale), {
    dateStyle: "medium",
    timeZone: "Europe/Istanbul",
  });
}

// One announcement's date and full message. The page shows the title above it.
export default async function AnnouncementDetails({
  announcement,
  locale,
}: {
  announcement: Announcement;
  locale: string;
}) {
  const t = await getTranslations("announcements");
  return (
    <>
      <p className="meta">
        {t("posted")} <time dateTime={announcement.createdAt}>{formatDate(announcement.createdAt, locale)}</time>
      </p>
      <div className="message">{announcement.content}</div>
    </>
  );
}

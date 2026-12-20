import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { getTranslations } from "next-intl/server";
import * as AuthController from "@/controllers/AuthController";
import * as HomeController from "@/controllers/HomeController";
import { formatDay } from "@/components/AnnouncementDetails";
import CampusSlideshow from "@/components/CampusSlideshow";
import HeaderOffset from "@/components/HeaderOffset";
import EmptyState from "@/components/EmptyState";
import HeroStats from "@/components/HeroStats";
import NetworkBackground from "@/components/NetworkBackground";
import RotatingWord from "@/components/RotatingWord";

// The page title follows the language (Week 12).
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("meta"))("home") };
}

// The first line of a message (the card cuts it with "…" if it is longer than one line).
function firstLine(text: string) {
  return text.split("\n").find((line) => line.trim() !== "")?.trim() ?? "";
}

// GET /: a centred hero, feature sections with real numbers and the newest announcements and
// job postings from the database, and the questions. Read-only: the page never changes anything.
export default async function Home() {
  // The numbers and lists change at runtime, so render on every request.
  await connection();
  const [{ ok, data }, members, user] = await Promise.all([
    HomeController.overview(),
    HomeController.memberCounts(),
    AuthController.currentUser(),
  ]);
  const t = await getTranslations("home");
  const tHero = await getTranslations("hero");

  return (
    <>
      {/* The campus photos are the hero's background; full width, with the page gutter inside. */}
      <section
        className="hero hero-photo full-bleed"
        aria-labelledby="home-title"
        style={{ position: "relative", isolation: "isolate" }}
      >
        <CampusSlideshow />
        <HeaderOffset />
        <NetworkBackground alumni={members?.alumni ?? 0} others={members?.others ?? 0} />
        <p className="eyebrow">{tHero("eyebrow")}</p>
        <h1 id="home-title">
          {tHero("title")}
          <RotatingWord />
        </h1>
        <p className="lead">{tHero("lead")}</p>
        <div className="button-row">
          {user ? (
            <Link href="/users" className="button primary">{tHero("seeUsers")}</Link>
          ) : (
            <Link href="/register" className="button primary">{tHero("signUp")}</Link>
          )}
          <Link href="/announcements" className="button">{tHero("readAnnouncements")}</Link>
        </div>
        <p className="hero-legend">
          <span aria-hidden="true" style={{ color: "#E8737B" }}>●</span> {tHero("legendAlumni")}{" "}
          <span aria-hidden="true" style={{ color: "#FFFFFF" }}>●</span> {tHero("legendStudents")} {tHero("legendNote")}
        </p>
      </section>

      {ok && data && <HeroStats users={data.counts.users} announcements={data.counts.announcements} jobPostings={data.counts.jobPostings} />}

      {ok && data ? (
        <>
          <section className="feature home-section" aria-labelledby="latest-announcements-title">
            <div className="feature-text">
              <h2 id="latest-announcements-title" className="home-section-title">{t("announcementsTitle")}</h2>
              <p>{t("announcementsText")}</p>
              <Link href="/announcements" className="text-link">
                {t("allAnnouncements")}<span aria-hidden="true"> →</span>
              </Link>
            </div>
            <div className="feature-card">
              {data.latestAnnouncements.length === 0 ? (
                <EmptyState
                  message={t("noAnnouncements")}
                  action={{ href: "/announcements#new-announcement", label: t("postAnnouncement") }}
                />
              ) : (
                <ul className="feature-list">
                  {data.latestAnnouncements.map((announcement) => (
                    <li key={announcement.id}>
                      <p className="feature-list-meta">
                        <time dateTime={announcement.createdAt}>{formatDay(announcement.createdAt)}</time>
                      </p>
                      <h3>
                        <Link href={`/announcements/${announcement.id}`}>{announcement.title}</Link>
                      </h3>
                      <p className="feature-list-meta first-line">{firstLine(announcement.content)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="feature home-section" aria-labelledby="latest-jobs-title">
            <div className="feature-text">
              <h2 id="latest-jobs-title" className="home-section-title">{t("jobsTitle")}</h2>
              <p>{t("jobsText")}</p>
              <Link href="/jobs" className="text-link">
                {t("seeAllJobs")}<span aria-hidden="true"> →</span>
              </Link>
            </div>
            <div className="feature-card dark">
              {data.latestJobPostings.length === 0 ? (
                <p className="feature-list-meta">{t("noJobs")}</p>
              ) : (
                <ul className="feature-list">
                  {data.latestJobPostings.map((job) => (
                    <li key={job.id}>
                      <h3>{job.title}</h3>
                      <p className="feature-list-meta">{job.city ? `${job.company} · ${job.city}` : job.company}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </>
      ) : (
        <p className="notice" role="status">{t("unavailable")}</p>
      )}

      <section id="questions" className="home-section" aria-labelledby="questions-title">
        <h2 id="questions-title" className="home-section-title">{t("questionsTitle")}</h2>
        <div className="faq-list">
          {(t.raw("questions") as { q: string; a: string }[]).map(({ q, a }) => (
            <details key={q} className="faq-item">
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}

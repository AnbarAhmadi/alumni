import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import * as HomeController from "@/controllers/HomeController";
import { formatDay } from "@/components/AnnouncementDetails";
import CountUp from "@/components/CountUp";
import EmptyState from "@/components/EmptyState";

export const metadata: Metadata = {
  title: "Home | Homecoming",
};

// The first line of a message (the card cuts it with "…" if it is longer than one line).
function firstLine(text: string) {
  return text.split("\n").find((line) => line.trim() !== "")?.trim() ?? "";
}

// The homepage questions: plain answers about what the site does today.
const QUESTIONS = [
  {
    q: "Who is Homecoming for?",
    a: "Graduates and current students of the Management Information Systems Department at Istanbul University.",
  },
  {
    q: "How do I create an account?",
    a: "Register with your email and a password, or log in with Google. Choose Alumni or Student; graduates also add their graduation year.",
  },
  {
    q: "Who can see the list of users?",
    a: "Only people who are logged in. Announcements are open to everyone.",
  },
  {
    q: "I forgot my password. What now?",
    a: "Use “Forgot your password?” on the log-in page. We send you a link that works once, for one hour.",
  },
  {
    q: "How do job postings work?",
    a: "Postings are added from the admin panel. When you are logged in, you can apply to a posting from the Jobs page and follow your applications.",
  },
  {
    q: "What comes next?",
    a: "An alumni directory with search, richer profiles, mentorship, events, careers and contact pages.",
  },
];

// GET /: a centred hero, feature sections with real numbers and the newest announcements and
// job postings from the database, and the questions. Read-only: the page never changes anything.
export default async function Home() {
  // The numbers and lists change at runtime, so render on every request.
  await connection();
  const { ok, data } = await HomeController.overview();

  return (
    <>
      <section className="hero" aria-labelledby="home-title">
        <p className="eyebrow">Management Information Systems · Istanbul University</p>
        <h1 id="home-title">Where our graduates are now</h1>
        <p className="lead">Users, department news and job postings, in one place.</p>
        <div className="button-row">
          <Link href="/users" className="button primary">See all users</Link>
          <Link href="/announcements" className="button">Read announcements</Link>
        </div>
      </section>

      {ok && data ? (
        <>
          <section className="feature home-section" aria-labelledby="numbers-title">
            <div className="feature-text">
              <h2 id="numbers-title" className="home-section-title">One place for the department</h2>
              <p>Graduates and students keep their details here, so you can see who studied with you and where they are now.</p>
              <Link href="/users" className="text-link">
                Find a graduate<span aria-hidden="true"> →</span>
              </Link>
            </div>
            <div className="feature-card">
              <dl className="stats">
                <div className="stat">
                  <dt>Users</dt>
                  <dd><CountUp value={data.counts.users} /></dd>
                </div>
                <div className="stat">
                  <dt>Announcements</dt>
                  <dd><CountUp value={data.counts.announcements} /></dd>
                </div>
                <div className="stat">
                  <dt>Job postings</dt>
                  <dd><CountUp value={data.counts.jobPostings} /></dd>
                </div>
              </dl>
            </div>
          </section>

          <section className="feature home-section" aria-labelledby="latest-announcements-title">
            <div className="feature-text">
              <h2 id="latest-announcements-title" className="home-section-title">Latest announcements</h2>
              <p>News from the department: events, deadlines and changes, newest first.</p>
              <Link href="/announcements" className="text-link">
                All announcements<span aria-hidden="true"> →</span>
              </Link>
            </div>
            <div className="feature-card">
              {data.latestAnnouncements.length === 0 ? (
                <EmptyState
                  message="No announcements yet. Post the first one."
                  action={{ href: "/announcements#new-announcement", label: "Post an announcement" }}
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
              <h2 id="latest-jobs-title" className="home-section-title">Latest job postings</h2>
              <p>Openings shared with our graduates and students. Log in to apply.</p>
              <Link href="/jobs" className="text-link">
                See all jobs<span aria-hidden="true"> →</span>
              </Link>
            </div>
            <div className="feature-card dark">
              {data.latestJobPostings.length === 0 ? (
                <p className="feature-list-meta">No postings yet.</p>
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
        <p className="notice" role="status">We can&apos;t show the latest numbers right now. Please try again later.</p>
      )}

      <section id="questions" className="home-section" aria-labelledby="questions-title">
        <h2 id="questions-title" className="home-section-title">Questions</h2>
        <div className="faq-list">
          {QUESTIONS.map(({ q, a }) => (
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

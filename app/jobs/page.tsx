import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { getTranslations } from "next-intl/server";
import * as JobsController from "@/controllers/JobsController";
import AdminNotices from "@/components/AdminNotices";
import EmptyState from "@/components/EmptyState";
import JobFilters from "@/components/JobFilters";
import { can } from "@/lib/access";
import { guardPage } from "@/lib/guard";
import { applyToJobAction } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("jobs"))("pageTitle") };
}

// GET /jobs (Week 10): every job posting, newest first (title, company, city, who posted it),
// with Apply, or "Applied" if this user already applied. Logged in; applying is always as
// the session user, and only for Students and Alumni (an admin sees no Apply button).
// Filters (?type=job|internship&company=...&city=...) narrow the list and live in the URL.
export default async function JobsPage({ searchParams }: PageProps<"/jobs">) {
  await connection();
  const user = (await guardPage("page /jobs", "/jobs"))!;
  const query = await searchParams;
  const { done, blocked, item } = query;
  const t = await getTranslations("jobs");
  const filters = JobsController.parseFilters(query);
  const { jobs, all, total, companies, cities } = await JobsController.search(user.id, filters);
  const activeCount = [filters.type !== "all", filters.company !== "", filters.city !== ""].filter(Boolean).length;
  // Week 11: only Students and Alumni apply; an admin sees the list with no Apply column.
  const canApply = can("form applyToJob", user);
  // The posting named in the notice, looked up in all postings (it may be hidden by a filter).
  const named = all.find((job) => job.id === Number(item));

  const doneMessage = done === "applied" && named ? t("applied", { title: named.title }) : undefined;
  const blockedMessage =
    blocked === "already" ? (named ? t("alreadyNamed", { title: named.title }) : t("already"))
    : blocked === "missing" ? t("missing")
    : undefined;

  return (
    <div className="stack">
      <section aria-labelledby="jobs-title">
        <h1 id="jobs-title">{t("title")}</h1>
        <p className="meta">
          {activeCount > 0 ? t("summaryFiltered", { count: jobs.length, total }) : t("summary", { count: jobs.length })}
          {canApply && (
            <>
              {" "}
              <Link href="/me/applications" className="text-link">{t("myApplications")}</Link>
            </>
          )}
        </p>
        <AdminNotices done={doneMessage} blocked={blockedMessage} />
        <JobFilters
          labels={{
            button: t("filters.button"),
            type: t("filters.type"),
            typeAll: t("filters.typeAll"),
            typeJob: t("filters.typeJob"),
            typeInternship: t("filters.typeInternship"),
            company: t("filters.company"),
            companyAll: t("filters.companyAll"),
            city: t("filters.city"),
            cityAll: t("filters.cityAll"),
            submit: t("filters.submit"),
            clear: t("filters.clear"),
          }}
          values={filters}
          companies={companies}
          cities={cities}
          activeCount={activeCount}
        />
        {jobs.length === 0 ? (
          <EmptyState message={total === 0 ? t("empty") : t("noMatches")} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">{t("table.title")}</th>
                  <th scope="col">{t("table.company")}</th>
                  <th scope="col">{t("table.city")}</th>
                  <th scope="col">{t("table.postedBy")}</th>
                  {canApply && <th scope="col"><span className="visually-hidden">{t("table.apply")}</span></th>}
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id} className={job.id === named?.id && done ? "highlight" : undefined}>
                    <td>{job.title}</td>
                    <td>{job.company}</td>
                    <td>{job.city ?? "—"}</td>
                    <td>
                      <Link href={`/users/${job.owner.id}`} className="table-name">{job.owner.fullName}</Link>
                    </td>
                    {canApply && (
                      <td className="actions">
                        {job.applied ? (
                          <button type="button" className="button" disabled>{t("table.appliedButton")}</button>
                        ) : (
                          <form action={applyToJobAction.bind(null, job.id)}>
                            <button type="submit" className="button primary">
                              {t("table.apply")}
                              <span className="visually-hidden">{t("table.applyFor", { title: job.title, company: job.company })}</span>
                            </button>
                          </form>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

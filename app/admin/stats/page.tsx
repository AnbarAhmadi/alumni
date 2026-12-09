import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import * as AdminController from "@/controllers/AdminController";
import StatBars from "@/components/StatBars";
import { guardPage } from "@/lib/guard";

export const metadata: Metadata = {
  title: "Statistics | Admin | Homecoming",
};

// GET /admin/stats (Week 11, ddd.md Statistics): where the graduates are, as totals and bar
// lists. Admin only (lib/access.ts). Every number comes from UserModel.stats (count, groupBy).
export default async function AdminStatsPage() {
  await connection();
  await guardPage("page /admin/stats", "/admin/stats");
  const stats = await AdminController.stats();
  const employedPercent = stats.alumni > 0 ? Math.round((stats.employed / stats.alumni) * 100) : 0;

  return (
    <div className="stack">
      <section aria-labelledby="admin-stats-title">
        <p className="page-back">
          <Link href="/admin" className="text-link">
            <span aria-hidden="true">← </span>Admin
          </Link>
        </p>
        <h1 id="admin-stats-title">Statistics</h1>
        <p className="meta">Where our graduates are. Alumni are users marked as graduates; percentages are of all alumni.</p>
      </section>

      <section aria-labelledby="stats-totals-title">
        <h2 id="stats-totals-title" className="section-title">Totals</h2>
        <dl className="stats">
          <div className="stat">
            <dt>Users</dt>
            <dd>{stats.users}</dd>
          </div>
          <div className="stat">
            <dt>Alumni</dt>
            <dd>{stats.alumni}</dd>
          </div>
          <div className="stat">
            <dt>Students</dt>
            <dd>{stats.roles.STUDENT}</dd>
          </div>
          <div className="stat">
            <dt>Admins</dt>
            <dd>{stats.roles.ADMIN}</dd>
          </div>
        </dl>
      </section>

      <section className="card stat-card" aria-labelledby="stats-employed-title">
        <h2 id="stats-employed-title" className="card-title">Employed</h2>
        <p className="stat-big">
          {employedPercent}%
          <span className="meta"> {stats.employed} of {stats.alumni} alumni have a current company set.</span>
        </p>
        <div className="bar-track" aria-hidden="true">
          <span className="bar-fill" style={{ width: `${employedPercent}%` }} />
        </div>
      </section>

      <div className="stat-grid">
        <StatBars id="stats-years-title" title="Alumni per graduation year" bars={stats.byYear} total={stats.alumni} />
        <StatBars id="stats-sectors-title" title="Alumni per sector" bars={stats.bySector} total={stats.alumni} />
        <StatBars id="stats-cities-title" title="Top 10 cities" bars={stats.topCities} total={stats.alumni} />
        <StatBars id="stats-companies-title" title="Top 10 companies" bars={stats.topCompanies} total={stats.alumni} />
      </div>
    </div>
  );
}

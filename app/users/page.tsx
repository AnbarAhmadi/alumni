import type { Metadata } from "next";
import { connection } from "next/server";
import * as UserDirectoryController from "@/controllers/UserDirectoryController";
import DirectoryFilters from "@/components/DirectoryFilters";
import EmptyState from "@/components/EmptyState";
import Pagination from "@/components/Pagination";
import UserTable from "@/components/UserTable";
import UserForm from "@/components/UserForm";
import { can } from "@/lib/access";
import Link from "next/link";
import { exportHref, hasFilters } from "@/lib/directory";
import { guardPage, viewerOf } from "@/lib/guard";
import { createUserAction, deleteUserAction } from "./actions";

export const metadata: Metadata = {
  title: "Alumni directory | Homecoming",
};

// GET /users: the alumni directory (Week 11, ddd.md Alumni directory): search, filters, sort
// and pages from the URL query, done on the server. The form below posts back to /users (Create).
// Access (lib/access.ts): logged in; the "Add a user" form only for an admin; emails only
// for an admin or the user themselves.
export default async function UsersPage({ searchParams }: PageProps<"/users">) {
  // Users change at runtime, so render on every request.
  await connection();
  const viewer = viewerOf(await guardPage("page /users", "/users"));
  const canAdd = can("form createUser", viewer);
  const canExport = can("GET /api/users/export.csv", viewer);
  const params = await searchParams;
  const { query, result, options } = await UserDirectoryController.index(params, viewer);
  const createdId = Number(params.created);
  const createdName = createdId ? await UserDirectoryController.nameOf(createdId) : null;
  const filtered = hasFilters(query);
  const count = `${result.total} ${result.total === 1 ? "user" : "users"}`;

  return (
    <div className="stack">
      <section aria-labelledby="users-title">
        <div className="page-header">
          <div>
            <h1 id="users-title">Alumni directory</h1>
            <p className="meta">Find graduates and students by name, company, year, city or sector.</p>
          </div>
          {canAdd && <a href="#new-user" className="button primary">Add a user</a>}
        </div>
        {createdName && (
          <p className="notice" role="status">
            Added {createdName}.
          </p>
        )}
        <DirectoryFilters query={query} options={options} />
        <div className="directory-bar">
          <p className="meta directory-count" role="status">
            {filtered ? `${count} found` : count}
            {result.pageCount > 1 && `, showing ${(result.page - 1) * result.pageSize + 1}–${(result.page - 1) * result.pageSize + result.users.length}`}
          </p>
          {/* Admin only (Week 11, ddd.md CSV export): every user matching the filters, not only this page.
              `download` makes Link leave the click to the browser, which saves the file. */}
          {canExport && result.total > 0 && (
            <Link href={exportHref(query)} prefetch={false} download className="button">
              Download CSV<span className="visually-hidden"> of the {count} {filtered ? "found" : "in the directory"}</span>
            </Link>
          )}
        </div>
        {result.users.length === 0 ? (
          filtered ? (
            <EmptyState message="No one matches these filters. Try fewer filters or another name." action={{ href: "/users", label: "Clear filters" }} />
          ) : canAdd ? (
            <EmptyState message="No users yet. Add the first one." action={{ href: "#new-user", label: "Add a user" }} />
          ) : (
            <EmptyState message="No users yet." />
          )
        ) : (
          <>
            <UserTable users={result.users} highlightId={createdId} deleteAction={deleteUserAction} viewer={viewer} />
            <Pagination query={query} page={result.page} pageCount={result.pageCount} />
          </>
        )}
      </section>

      {canAdd && (
        <section id="new-user" className="card" aria-labelledby="new-user-title">
          <h2 id="new-user-title" className="section-title">Add a user</h2>
          <UserForm action={createUserAction} submitLabel="Add user" />
        </section>
      )}
    </div>
  );
}

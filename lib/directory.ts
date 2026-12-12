// Alumni directory (Week 11, ddd.md Alumni directory): the URL query of /users and
// GET /api/users, read in one place. No server imports, so pages and components can use it.
import type { Role } from "@/lib/access";
import { nullCharMessage } from "@/lib/nullChar";

export const PAGE_SIZE = 10;
export const Q_MAX = 100;
export const ROLES: readonly Role[] = ["ADMIN", "ALUMNI", "STUDENT"];
export const SORTS = ["name", "year"] as const;
export type Sort = (typeof SORTS)[number];

export type DirectoryQuery = {
  q?: string;
  role?: Role;
  graduationYear?: number;
  city?: string;
  sector?: string;
  sort: Sort;
  page: number;
};

// The values each dropdown offers: the distinct values saved in users (see UserModel).
export type DirectoryOptions = { graduationYears: number[]; cities: string[]; sectors: string[] };

export type DirectoryPage<T> = { users: T[]; total: number; page: number; pageSize: number; pageCount: number };

type Params = URLSearchParams | Record<string, string | string[] | undefined>;

function read(params: Params, name: string): string {
  const value = params instanceof URLSearchParams ? params.get(name) : params[name];
  return (Array.isArray(value) ? value[0] : value ?? "").trim();
}

const WHOLE = /^\d+$/;

// "strict" (the API): the first wrong value is returned as `error` (a 400). "lenient" (the
// page): a wrong value is ignored, as if it were not in the URL. An empty value is never set.
export function parseDirectoryQuery(params: Params, mode: "strict" | "lenient"): { query: DirectoryQuery; error?: string } {
  const query: DirectoryQuery = { sort: "name", page: 1 };
  let error: string | undefined;
  const wrong = (message: string) => {
    error ??= message;
  };

  // A value with a null character never reaches the database: ignored on the page, a 400 on the API.
  const text = (name: string) => {
    const value = read(params, name);
    if (!value.includes("\u0000")) return value;
    wrong(nullCharMessage(name));
    return "";
  };

  const q = text("q");
  if (q) {
    if ([...q].length > Q_MAX) {
      if (mode === "strict") wrong(`"q" must be at most ${Q_MAX} characters.`);
      else query.q = [...q].slice(0, Q_MAX).join("");
    } else query.q = q;
  }

  const role = text("role");
  if (role) {
    if (ROLES.includes(role as Role)) query.role = role as Role;
    else wrong(`"role" must be one of: ${ROLES.join(", ")}.`);
  }

  const year = text("graduationYear");
  if (year) {
    if (WHOLE.test(year) && Number(year) <= 9999) query.graduationYear = Number(year);
    else wrong('"graduationYear" must be a whole number.');
  }

  const city = text("city");
  if (city) query.city = city;
  const sector = text("sector");
  if (sector) query.sector = sector;

  const sort = text("sort");
  if (sort) {
    if (SORTS.includes(sort as Sort)) query.sort = sort as Sort;
    else wrong('"sort" must be "name" or "year".');
  }

  const page = text("page");
  if (page) {
    if (WHOLE.test(page) && Number(page) >= 1 && Number(page) <= 1_000_000) query.page = Number(page);
    else wrong('"page" must be a whole number from 1.');
  }

  return mode === "strict" && error ? { query, error } : { query };
}

// True when any filter (not the sort or the page) is set.
export function hasFilters(query: DirectoryQuery): boolean {
  return Boolean(query.q || query.role || query.graduationYear || query.city || query.sector);
}

// The /users link for a query, with some values changed (e.g. another page). Defaults are left
// out, so a plain list is just /users.
export function directoryHref(query: DirectoryQuery, change: Partial<DirectoryQuery> = {}): string {
  const all = { ...query, ...change };
  const params = new URLSearchParams();
  if (all.q) params.set("q", all.q);
  if (all.role) params.set("role", all.role);
  if (all.graduationYear) params.set("graduationYear", String(all.graduationYear));
  if (all.city) params.set("city", all.city);
  if (all.sector) params.set("sector", all.sector);
  if (all.sort !== "name") params.set("sort", all.sort);
  if (all.page > 1) params.set("page", String(all.page));
  const text = params.toString();
  return text ? `/users?${text}` : "/users";
}

// The CSV export (Week 11, ddd.md CSV export) of the same filters and sort: every page.
export function exportHref(query: DirectoryQuery): string {
  return directoryHref(query, { page: 1 }).replace(/^\/users/, "/api/users/export.csv");
}

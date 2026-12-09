// Web controller for reading the /users directory and the /users/[id] profile with the
// alumni status (isAlumni, graduationYear). Read-only: creating, editing and deleting
// still go through UserController and the server actions. All data access goes through UserModel.
// Week 11: the directory's search, filters, sort and pages (ddd.md Alumni directory), and
// the email only for an admin or the user themselves (ddd.md Email privacy).
import type { Viewer } from "@/lib/access";
import { parseDirectoryQuery, type DirectoryOptions, type DirectoryPage, type DirectoryQuery } from "@/lib/directory";
import { hideEmail, UserModel, type UserAccount, type UserProfile, type WithPrivateEmail } from "@/models/User";
import type { Result } from "./UserController";

function toId(id: string | number) {
  return typeof id === "number" ? id : /^\d+$/.test(id) ? Number(id) : NaN;
}

export type DirectoryView = {
  query: DirectoryQuery;
  result: DirectoryPage<WithPrivateEmail<UserAccount>>;
  options: DirectoryOptions;
};

// /users?q=...&role=...: a wrong value in the URL is ignored (the page never fails on it).
export async function index(searchParams: Record<string, string | string[] | undefined>, viewer: Viewer): Promise<DirectoryView> {
  const { query } = parseDirectoryQuery(searchParams, "lenient");
  const [result, options] = await Promise.all([UserModel.searchDirectory(query, viewer), UserModel.directoryOptions()]);
  return { query, result, options };
}

// The name of a just-added user, for the "Added ..." line (they may be on another page).
export async function nameOf(id: number): Promise<string | null> {
  return (await UserModel.getById(id))?.fullName ?? null;
}

export async function profile(id: string | number, viewer: Viewer): Promise<Result<WithPrivateEmail<UserProfile>>> {
  const user = await UserModel.getProfile(toId(id));
  if (!user) return { ok: false, error: `User "${id}" not found.` };
  return { ok: true, data: hideEmail(user, viewer) };
}

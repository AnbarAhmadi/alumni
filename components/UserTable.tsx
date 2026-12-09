import Link from "next/link";
import type { UserAccount, WithPrivateEmail } from "@/models/User";
import { can, type Viewer } from "@/lib/access";
import { ROLE_LABELS } from "@/lib/navigation";
import DeleteUserButton from "./DeleteUserButton";

type Props = {
  users: WithPrivateEmail<UserAccount>[]; // one page of the directory (never empty here)
  highlightId?: number; // a just-created user, highlighted if on this page
  // Server action that deletes the user with the given id.
  deleteAction: (id: number) => Promise<void>;
  viewer: Viewer; // who is looking: Edit and Delete show only on rows they may change
};

const none = <span className="muted">—</span>;

// "ayse@example.com" may wrap only before the "@" (never inside a word), so the table fits.
function breakableEmail(email: string) {
  const at = email.lastIndexOf("@");
  return at > 0 ? (
    <>
      {email.slice(0, at)}
      <wbr />
      {email.slice(at)}
    </>
  ) : email;
}

// The directory as a table (DESIGN.md ref-2; Week 11, ddd.md Alumni directory): name (a link
// to the profile), role, graduation year, company, job title, city and email, with Edit and
// Delete at the end of the rows the viewer may change. The email is there only for an admin
// or the user themselves (ddd.md Email privacy); otherwise "Hidden". On a phone the table
// scrolls sideways inside .table-wrap. Hiding buttons is only looks: the guard checks.
export default function UserTable({ users, highlightId, deleteAction, viewer }: Props) {
  return (
    <div className="table-wrap">
      <table className="table directory-table">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Role</th>
            <th scope="col">Year<span className="visually-hidden"> of graduation</span></th>
            <th scope="col">Company</th>
            <th scope="col">Job title</th>
            <th scope="col">City</th>
            <th scope="col">Email</th>
            <th scope="col"><span className="visually-hidden">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id} className={user.id === highlightId ? "highlight" : undefined}>
              <td>
                <Link href={`/users/${user.id}`} className="table-name">{user.fullName}</Link>
              </td>
              <td>{user.role === "STUDENT" ? ROLE_LABELS[user.role] : <span className="badge">{ROLE_LABELS[user.role]}</span>}</td>
              <td>{user.graduationYear ?? none}</td>
              <td>{user.currentCompany ?? none}</td>
              <td>{user.jobTitle ?? none}</td>
              <td>{user.city ?? none}</td>
              <td className="email">{user.email ? breakableEmail(user.email) : <span className="muted">Hidden</span>}</td>
              <td className="actions">
                {can("page /users/[id]/edit", viewer, user.id) && (
                  <Link href={`/users/${user.id}/edit`} className="button compact">
                    Edit<span className="visually-hidden"> {user.fullName}</span>
                  </Link>
                )}
                {can("form deleteUser", viewer, user.id) && (
                  <DeleteUserButton action={deleteAction.bind(null, user.id)} name={user.fullName} compact />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

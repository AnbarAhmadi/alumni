import { sectorLabel } from "@/lib/career";
import type { UserWithStatus, WithPrivateEmail } from "@/models/User";

// "Şelale Öztürk" -> "ŞÖ": the first letter of the first and the last name,
// uppercased with Turkish rules (i -> İ).
function initials(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  const letters = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts;
  return letters.map((part) => part.charAt(0).toLocaleUpperCase("tr-TR")).join("");
}

// The profile header: initials avatar, the name in large serif, and the user's details,
// with the career info (Week 11: company, job title, city, sector, LinkedIn and bio).
// roleLabel (Week 10, /me): shown as the badge instead of "Alumni".
// Week 11: the Email line only when the email is there (an admin or the user themselves).
export default function UserDetails({ user, roleLabel }: { user: WithPrivateEmail<UserWithStatus>; roleLabel?: string }) {
  return (
    <div className="profile">
      <div className="profile-head">
        <span className="avatar" aria-hidden="true">{initials(user.fullName)}</span>
        <div>
          <h1 id="profile-title">{user.fullName}</h1>
          {roleLabel ? <span className="badge">{roleLabel}</span> : user.isAlumni && <span className="badge">Alumni</span>}
        </div>
      </div>
      <dl className="facts">
        {user.email && (
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
        )}
        <div>
          <dt>School</dt>
          <dd>{user.school ?? "—"}</dd>
        </div>
        <div>
          <dt>Graduation year</dt>
          <dd>{user.graduationYear ?? "—"}</dd>
        </div>
        <div>
          <dt>Current company</dt>
          <dd>{user.currentCompany ?? "—"}</dd>
        </div>
        <div>
          <dt>Job title</dt>
          <dd>{user.jobTitle ?? "—"}</dd>
        </div>
        <div>
          <dt>City</dt>
          <dd>{user.city ?? "—"}</dd>
        </div>
        <div>
          <dt>Sector</dt>
          <dd>{sectorLabel(user.sector, user.sectorOther) ?? "—"}</dd>
        </div>
        <div>
          <dt>LinkedIn</dt>
          <dd>
            {user.linkedinUrl ? (
              <a href={user.linkedinUrl} rel="noopener noreferrer nofollow">
                {user.linkedinUrl.replace(/^https:\/\/(www\.)?/, "")}
              </a>
            ) : (
              "—"
            )}
          </dd>
        </div>
      </dl>
      {user.bio && (
        <section className="profile-bio" aria-labelledby="profile-bio-title">
          <h2 id="profile-bio-title" className="card-title">About</h2>
          <p className="message">{user.bio}</p>
        </section>
      )}
    </div>
  );
}

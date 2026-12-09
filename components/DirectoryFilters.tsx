import Link from "next/link";
import { hasFilters, ROLES, type DirectoryOptions, type DirectoryQuery } from "@/lib/directory";
import { ROLE_LABELS } from "@/lib/navigation";

// The directory's search and filters (Week 11, ddd.md Alumni directory): a GET form, so the
// filters end up in the URL (a link can be shared) and it works without JavaScript. The
// dropdowns offer only values that exist in the data. Going to page 1 is automatic (no page field).
export default function DirectoryFilters({ query, options }: { query: DirectoryQuery; options: DirectoryOptions }) {
  const select = (name: string, label: string, anyLabel: string, values: { value: string; label: string }[], current?: string | number) => (
    <div className="field">
      <label htmlFor={`directory-${name}`}>{label}</label>
      <select id={`directory-${name}`} name={name} defaultValue={current === undefined ? "" : String(current)}>
        <option value="">{anyLabel}</option>
        {values.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
  );
  const plain = (values: (string | number)[]) => values.map((value) => ({ value: String(value), label: String(value) }));

  return (
    <form method="get" action="/users" className="directory-filters" role="search" aria-label="Search the directory">
      <div className="field directory-q">
        <label htmlFor="directory-q">Name or company</label>
        <input id="directory-q" name="q" type="search" maxLength={100} defaultValue={query.q ?? ""} placeholder="e.g. Ayşe or Trendyol" />
      </div>
      {select("role", "Role", "Any role", ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role] })), query.role)}
      {select("graduationYear", "Graduation year", "Any year", plain(options.graduationYears), query.graduationYear)}
      {select("city", "City", "Any city", plain(options.cities), query.city)}
      {select("sector", "Sector", "Any sector", plain(options.sectors), query.sector)}
      {select("sort", "Sort by", "Name (A–Z)", [{ value: "year", label: "Graduation year (newest first)" }], query.sort === "year" ? "year" : undefined)}
      <div className="directory-actions">
        <button type="submit" className="button primary">Search</button>
        {hasFilters(query) && <Link href="/users" className="text-link">Clear filters</Link>}
      </div>
    </form>
  );
}

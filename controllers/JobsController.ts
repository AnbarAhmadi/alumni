// For /jobs (Week 10): every job posting with its poster's name, and Apply. The applicant
// is always the SESSION user (the caller passes the guard's user), never an id from the form.
import { ApplicationModel, ConflictError, ValidationError } from "@/models/Application";
import { JobPostingModel, type JobPostingWithOwner } from "@/models/JobPosting";

export type JobListItem = JobPostingWithOwner & { applied: boolean };

// Newest first, each marked if this user already applied to it.
export async function list(userId: number): Promise<JobListItem[]> {
  const [postings, mine] = await Promise.all([JobPostingModel.getAllWithOwner(), ApplicationModel.getAllByUser(userId)]);
  const applied = new Set(mine.map((a) => a.jobPostingId));
  return postings.map((posting) => ({ ...posting, applied: applied.has(posting.id) }));
}

// ---------- Filters (read-only; they use only title, company and city) ----------

export type JobType = "all" | "job" | "internship";
export type JobFilters = { type: JobType; company: string; city: string };

// An internship is a posting whose title contains "staj" (Staj, Stajyer, ...) or the word
// "intern" / "internship" (not "International" or "Internal"), case-insensitive.
const INTERNSHIP = /staj|\bintern(?:s|ship|ships)?\b/i;
export function isInternship(title: string): boolean {
  return INTERNSHIP.test(title);
}

type RawParam = string | string[] | undefined;
const first = (value: RawParam) => (Array.isArray(value) ? value[0] : value) ?? "";

// Reads the filters from the URL's query; anything unknown means "no filter".
export function parseFilters(query: { type?: RawParam; company?: RawParam; city?: RawParam }): JobFilters {
  const type = first(query.type);
  return {
    type: type === "job" || type === "internship" ? type : "all",
    company: first(query.company).trim(),
    city: first(query.city).trim(),
  };
}

const distinct = (values: (string | undefined)[]) =>
  [...new Set(values.filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b));

// The postings that match every filter, plus all postings, how many there are and the
// companies and cities to offer in the filter lists (from all postings).
export async function search(userId: number, filters: JobFilters) {
  const all = await list(userId);
  const jobs = all.filter(
    (job) =>
      (filters.type === "all" || isInternship(job.title) === (filters.type === "internship")) &&
      (!filters.company || job.company === filters.company) &&
      (!filters.city || job.city === filters.city),
  );
  return {
    jobs,
    all,
    total: all.length,
    companies: distinct(all.map((job) => job.company)),
    cities: distinct(all.map((job) => job.city)),
  };
}

// Same model call and duplicate rule as POST /api/jobs/[id]/applications: status is
// always "applied" (the database default); a second application gives "already".
export async function apply(userId: number, jobPostingId: number): Promise<"applied" | "already" | "missing"> {
  if (!(await JobPostingModel.getById(jobPostingId))) return "missing";
  try {
    await ApplicationModel.create({ userId, jobPostingId });
    return "applied";
  } catch (err) {
    if (err instanceof ConflictError) return "already";
    if (err instanceof ValidationError) return "missing";
    throw err;
  }
}

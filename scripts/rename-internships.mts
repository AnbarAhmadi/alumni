// One-off: renames about 8 existing job postings to internship titles. Titles only; nothing
// else about a posting changes. Postings that already look like internships are skipped,
// so running it twice changes nothing the second time.
//
//   npx tsx --env-file=.env scripts/rename-internships.mts          # do it
//   npx tsx --env-file=.env scripts/rename-internships.mts --dry    # only print the plan
import { JobPostingModel } from "../models/JobPosting.ts";
import { isInternship } from "../controllers/JobsController.ts";

const TITLES = [
  "Yazılım Stajyeri",
  "Data Analyst Intern",
  "İş Analisti Stajyeri",
  "Business Analyst Intern",
  "Veri Bilimi Stajyeri",
  "Product Management Intern",
  "Siber Güvenlik Stajyeri",
  "IT Support Intern",
];

const dry = process.argv.includes("--dry");
const postings = (await JobPostingModel.getAll()).filter((p) => !isInternship(p.title));

// Spread the choice over the table instead of taking the first eight.
const step = Math.max(1, Math.floor(postings.length / TITLES.length));
const picked = TITLES.map((title, i) => ({ title, posting: postings[i * step] })).filter((x) => x.posting);

for (const { title, posting } of picked) {
  console.log(`#${posting.id} (${posting.company}): "${posting.title}" -> "${title}"`);
  if (!dry) await JobPostingModel.update(posting.id, { title });
}
console.log(dry ? "Dry run: nothing changed." : `Renamed ${picked.length} postings.`);
process.exit(0);

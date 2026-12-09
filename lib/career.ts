// Career info (Week 11, ddd.md Career info): the field names, the fixed list of sectors and the
// length limits. On its own, with no server imports, so the forms (client components) can use
// it too. The rules themselves are checked in models/User.ts (checkCareer).
export const CAREER_FIELDS = ["currentCompany", "jobTitle", "city", "sector", "sectorOther", "linkedinUrl", "bio"] as const;
export type CareerField = (typeof CAREER_FIELDS)[number];

// The fixed list of sectors (ddd.md); the forms show it as a dropdown. With "Other" the person
// types their own sector in sectorOther.
export const OTHER_SECTOR = "Other";
export const SECTORS = [
  "Information Technology",
  "Banking & Finance",
  "Consulting",
  "E-commerce & Retail",
  "Manufacturing",
  "Telecommunications",
  "Healthcare",
  "Education & Research",
  "Public Sector",
  "Non-profit & International Orgs",
  "Media & Marketing",
  "Logistics & Supply Chain",
  "Entrepreneurship",
  OTHER_SECTOR,
] as const;

// The sector to show: the typed one for "Other", otherwise the saved value (even an old one).
export function sectorLabel(sector?: string | null, sectorOther?: string | null): string | undefined {
  if (!sector) return undefined;
  return sector === OTHER_SECTOR && sectorOther ? sectorOther : sector;
}

// The most characters each career text may have (counted in Unicode characters).
export const CAREER_LIMITS: Record<Exclude<CareerField, "sector">, number> = {
  currentCompany: 100,
  jobTitle: 100,
  city: 80,
  sectorOther: 60,
  linkedinUrl: 200,
  bio: 500,
};

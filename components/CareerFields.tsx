"use client";

import { useRef, useState } from "react";
import { CAREER_LIMITS, OTHER_SECTOR, SECTORS, type CareerField } from "@/lib/career";

// The career info fields (Week 11, ddd.md Career info), shared by the /me form and the
// /users/:id/edit form: company, job title, city, sector (a dropdown of the fixed list),
// LinkedIn and bio. With "Other" the person types their sector in "Your sector". Each label is above its field and each error right under it.
// The server checks every rule; the browser limits are only a help.
type Props = {
  formId: string;
  valueOf: (field: CareerField) => string;
  errorOf: (field: CareerField) => string | undefined; // already in plain words
};

export const CAREER_LABELS: Record<CareerField, string> = {
  currentCompany: "Current company",
  jobTitle: "Job title",
  city: "City",
  sector: "Sector",
  sectorOther: "Your sector",
  linkedinUrl: "LinkedIn",
  bio: "Bio",
};

// Plain words for the website (BRAND.md Voice); the API keeps the model's messages.
export function careerError(field: CareerField, message: string): string {
  const label = CAREER_LABELS[field];
  if (field === "linkedinUrl") return "Enter your LinkedIn address, starting with https://www.linkedin.com/";
  if (message.includes("null character")) return `${label} can't contain the null character.`;
  if (field === "sector") return "Choose a sector from the list.";
  if (field === "sectorOther" && message.includes("required")) return "Type your sector, or choose one from the list.";
  if (message.includes("at most")) return `${label} can be at most ${CAREER_LIMITS[field as keyof typeof CAREER_LIMITS]} characters.`;
  if (message.includes("must be text")) return `${label} must be text.`;
  return message;
}

export default function CareerFields({ formId, valueOf, errorOf }: Props) {
  const ids = (field: CareerField, hint = false) => {
    const id = `${formId}-${field}`;
    const error = errorOf(field);
    return {
      id,
      error,
      errorId: `${id}-error`,
      describedBy: [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined,
    };
  };

  const errorText = (field: CareerField) => {
    const { error, errorId } = ids(field);
    return error ? (
      <p id={errorId} className="form-error" role="alert">
        {error}
      </p>
    ) : null;
  };

  const textField = (field: Exclude<CareerField, "sector" | "sectorOther" | "bio">, type: string, autoComplete: string, hint?: string) => {
    const { id, error, describedBy } = ids(field, Boolean(hint));
    return (
      <div className={error ? "field invalid" : "field"}>
        <label htmlFor={id}>{CAREER_LABELS[field]} (optional)</label>
        {hint && <p id={`${id}-hint`} className="field-hint">{hint}</p>}
        <input
          id={id}
          name={field}
          type={type}
          autoComplete={autoComplete}
          maxLength={CAREER_LIMITS[field]}
          defaultValue={valueOf(field)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
        />
        {errorText(field)}
      </div>
    );
  };

  const sector = ids("sector");
  const other = ids("sectorOther", true);
  // A saved sector that is no longer on the list stays a choice, so saving keeps it.
  const savedSector = valueOf("sector");
  const oldSector = savedSector && !SECTORS.includes(savedSector as (typeof SECTORS)[number]) ? savedSector : null;
  // Only marks "Your sector" required in the browser; the server decides either way.
  const [chosen, setChosen] = useState(savedSector);
  const otherInput = useRef<HTMLInputElement>(null);
  // Switching from another sector to "Other" starts with an empty box, never an old value.
  const changeSector = (next: string) => {
    if (next === OTHER_SECTOR && chosen !== OTHER_SECTOR && otherInput.current) otherInput.current.value = "";
    setChosen(next);
  };
  const bio = ids("bio", true);

  return (
    <fieldset className="career-fields">
      <legend>Career</legend>
      {textField("currentCompany", "text", "organization")}
      {textField("jobTitle", "text", "organization-title")}
      {textField("city", "text", "address-level2")}
      <div className={sector.error ? "field invalid" : "field"}>
        <label htmlFor={sector.id}>Sector (optional)</label>
        <select
          id={sector.id}
          name="sector"
          defaultValue={savedSector}
          onChange={(event) => changeSector(event.target.value)}
          aria-invalid={sector.error ? true : undefined}
          aria-describedby={sector.describedBy}
        >
          <option value="">No sector</option>
          {oldSector && <option value={oldSector}>{oldSector} (old)</option>}
          {SECTORS.map((name) => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>
        {errorText("sector")}
      </div>
      <div className={other.error ? "field sector-other invalid" : "field sector-other"}>
        <label htmlFor={other.id}>Your sector</label>
        <p id={`${other.id}-hint`} className="field-hint">Only when the sector is Other, up to {CAREER_LIMITS.sectorOther} characters.</p>
        <input
          id={other.id}
          ref={otherInput}
          name="sectorOther"
          type="text"
          maxLength={CAREER_LIMITS.sectorOther}
          required={chosen === OTHER_SECTOR}
          defaultValue={valueOf("sectorOther")}
          aria-invalid={other.error ? true : undefined}
          aria-describedby={other.describedBy}
        />
        {errorText("sectorOther")}
      </div>
      {textField("linkedinUrl", "url", "url", "For example https://www.linkedin.com/in/your-name")}
      <div className={bio.error ? "field invalid" : "field"}>
        <label htmlFor={bio.id}>Bio (optional)</label>
        <p id={`${bio.id}-hint`} className="field-hint">A few lines about you, up to {CAREER_LIMITS.bio} characters.</p>
        <textarea
          id={bio.id}
          name="bio"
          rows={4}
          maxLength={CAREER_LIMITS.bio}
          defaultValue={valueOf("bio")}
          aria-invalid={bio.error ? true : undefined}
          aria-describedby={bio.describedBy}
        />
        {errorText("bio")}
      </div>
    </fieldset>
  );
}

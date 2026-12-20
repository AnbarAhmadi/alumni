"use client";

// The filters of /jobs: a GET form, so the choices live in the URL (shareable links).
// On narrow screens the form is collapsed behind a "Filters" button.
import { useId, useRef, useState } from "react";
import Link from "next/link";
import styles from "./JobFilters.module.css";

export type JobFiltersLabels = {
  button: string;
  type: string;
  typeAll: string;
  typeJob: string;
  typeInternship: string;
  company: string;
  companyAll: string;
  city: string;
  cityAll: string;
  submit: string;
  clear: string;
};

type Props = {
  labels: JobFiltersLabels;
  values: { type: string; company: string; city: string };
  companies: string[];
  cities: string[];
  activeCount: number;
};

export default function JobFilters({ labels, values, companies, cities, activeCount }: Props) {
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const panelId = useId();
  // Submit as soon as a choice changes (the submit button stays for browsers without JavaScript).
  const submit = () => formRef.current?.requestSubmit();

  return (
    <div className={styles.filters}>
      <button
        type="button"
        className={`button ${styles.toggle}`}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        {labels.button}
        {activeCount > 0 && ` (${activeCount})`}
      </button>
      <form
        ref={formRef}
        id={panelId}
        method="get"
        action="/jobs"
        className={`${styles.panel} ${open ? styles.open : ""}`}
        // Remount when the URL's filters change, so "Clear filters" resets the fields.
        key={`${values.type}|${values.company}|${values.city}`}
      >
        <label className={styles.field}>
          <span>{labels.type}</span>
          <select name="type" defaultValue={values.type} onChange={submit}>
            <option value="all">{labels.typeAll}</option>
            <option value="job">{labels.typeJob}</option>
            <option value="internship">{labels.typeInternship}</option>
          </select>
        </label>
        <label className={styles.field}>
          <span>{labels.company}</span>
          <select name="company" defaultValue={values.company} onChange={submit}>
            <option value="">{labels.companyAll}</option>
            {companies.map((company) => (
              <option key={company} value={company}>{company}</option>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          <span>{labels.city}</span>
          <select name="city" defaultValue={values.city} onChange={submit}>
            <option value="">{labels.cityAll}</option>
            {cities.map((city) => (
              <option key={city} value={city}>{city}</option>
            ))}
          </select>
        </label>
        <div className={styles.actions}>
          <button type="submit" className="button primary">{labels.submit}</button>
          {activeCount > 0 && <Link href="/jobs" className="button">{labels.clear}</Link>}
        </div>
      </form>
    </div>
  );
}

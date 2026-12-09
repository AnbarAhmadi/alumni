import Link from "next/link";
import { directoryHref, type DirectoryQuery } from "@/lib/directory";

// "Page 2 of 3" with Previous and Next (Week 11, ddd.md Alumni directory). The links keep the
// filters and the sort. Nothing is shown when everything fits on one page.
export default function Pagination({ query, page, pageCount }: { query: DirectoryQuery; page: number; pageCount: number }) {
  if (pageCount <= 1) return null;
  return (
    <nav className="pagination" aria-label="Pages">
      {page > 1 ? (
        <Link href={directoryHref(query, { page: page - 1 })} className="button" rel="prev">
          <span aria-hidden="true">← </span>Previous
        </Link>
      ) : (
        <span className="button" aria-disabled="true">
          <span aria-hidden="true">← </span>Previous
        </span>
      )}
      <p className="meta" aria-current="page">
        Page {page} of {pageCount}
      </p>
      {page < pageCount ? (
        <Link href={directoryHref(query, { page: page + 1 })} className="button" rel="next">
          Next<span aria-hidden="true"> →</span>
        </Link>
      ) : (
        <span className="button" aria-disabled="true">
          Next<span aria-hidden="true"> →</span>
        </span>
      )}
    </nav>
  );
}

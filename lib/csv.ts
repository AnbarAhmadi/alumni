// CSV (Week 11, ddd.md CSV export): RFC 4180 text that Excel opens with Turkish letters,
// and safe against CSV injection. No server imports.

// A cell starting with one of these could run as a formula in a spreadsheet (OWASP "CSV
// injection"): = + - @, and a tab or carriage return.
const FORMULA_START = /^[=+\-@\t\r]/;

// One cell: an apostrophe before a formula start, then quoted if it holds a comma, a quote
// or a line break (quotes doubled). null and undefined are an empty cell.
export function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (FORMULA_START.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

// The whole file: a UTF-8 byte order mark (so Excel reads UTF-8), a header row, then one row
// per record, with CRLF line ends.
export function toCsv(header: string[], rows: (string | number | null | undefined)[][]): string {
  const lines = [header, ...rows].map((row) => row.map(csvCell).join(","));
  return `﻿${lines.join("\r\n")}\r\n`;
}

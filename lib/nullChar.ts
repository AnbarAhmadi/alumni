// The null character (U+0000, "%00" in a URL, "\u0000" in JSON) can't be stored in
// PostgreSQL text: a query holding it fails with a 500. So it is refused where input comes
// in (ddd.md, Null characters): parseBody (API bodies), parseDirectoryQuery (the URL query)
// and the model validators (every form, through rejectNullChars in models/User.ts).
// No server imports.

export const nullCharMessage = (field: string) => `"${field}" can't contain the null character.`;

// True when the value, or any key or value inside it, holds a null character.
export function hasNullChar(value: unknown): boolean {
  if (typeof value === "string") return value.includes("\u0000");
  if (typeof value !== "object" || value === null) return false;
  return Object.entries(value).some(([key, item]) => key.includes("\u0000") || hasNullChar(item));
}

// The names of the input's fields that hold a null character (empty: all clean).
export function nullCharFields(input: object): string[] {
  return Object.entries(input)
    .filter(([key, value]) => key.includes("\u0000") || hasNullChar(value))
    .map(([key]) => key.replaceAll("\u0000", ""));
}

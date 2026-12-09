// Keeps password hashes (Week 10), tokens and secret settings such as the Mailtrap token and the
// Google client secret (Week 11) out of logs. Prisma's error messages print the
// arguments of the failed query, so an unexpected error while saving a user would
// otherwise show the passwordHash in the terminal and in logs/error.log.

// A bcrypt hash: $2a$, $2b$, $2x$ or $2y$, the cost, then 53 characters of salt and hash.
const BCRYPT_HASH = /\$2[abxy]\$\d{2}\$[./A-Za-z0-9]{53}/g;

// A secret value in a URL or JSON (Week 11): a reset token (token=..., "token":"...", a
// tokenHash), and for Login with Google the code, the state and Google's tokens
// (access_token, id_token, refresh_token: their names end in "token"). Google's values
// can hold ".", "/" and "%", so everything up to the next separator is replaced.
const RESET_TOKEN = /((?:token|tokenHash|code|state)(?:=|"\s*:\s*"))[^\s&"',;]{16,}/gi;

// Secret settings whose values must never reach a log (Week 11). Only the names are listed;
// the values are read from the environment when a text is redacted.
const SECRET_SETTINGS = ["MAILTRAP_API_TOKEN", "GOOGLE_CLIENT_SECRET", "DATABASE_URL"];

// The password in a connection string (postgresql://user:password@host), Deployment.
const URL_PASSWORD = /(\b[a-z][a-z0-9+.-]*:\/\/[^:\/\s@]+:)[^@\s]+@/gi;

export function redactSecrets(text: string): string {
  let result = text.replace(BCRYPT_HASH, "[redacted]").replace(RESET_TOKEN, "$1[redacted]").replace(URL_PASSWORD, "$1[redacted]@");
  for (const name of SECRET_SETTINGS) {
    const value = process.env[name]?.trim();
    if (value && value.length >= 8) result = result.split(value).join("[redacted]");
  }
  return result;
}

// Removes hashes from an error's message and stack in place, so whoever logs it
// later (withLogger, or Next.js for a server action) never sees them.
export function scrubError(err: unknown): void {
  if (!(err instanceof Error)) return;
  err.message = redactSecrets(err.message);
  if (err.stack) err.stack = redactSecrets(err.stack);
}

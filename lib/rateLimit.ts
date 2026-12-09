// Rate limiting (Week 11, ddd.md Rate limiting): simple in-memory counters per key, against
// password guessing and mail flooding. Called by the controllers of login, forgot password,
// register and the Google login start.
//
// In memory only: the counts reset when the server restarts, and each server process counts
// on its own. Kept on globalThis so a hot reload in development doesn't empty it.

import { clientIp } from "./site";
export const TOO_MANY = "Too many attempts, try again later.";

const MINUTE = 60 * 1000;

export const LIMITS = {
  login: { max: 5, windowMs: 15 * MINUTE, blockMs: 15 * MINUTE }, // failed logins only
  forgot: { max: 5, windowMs: 15 * MINUTE, blockMs: 15 * MINUTE },
  register: { max: 10, windowMs: 15 * MINUTE, blockMs: 15 * MINUTE },
  google: { max: 10, windowMs: 15 * MINUTE, blockMs: 15 * MINUTE },
} as const;
export type LimitKind = keyof typeof LIMITS;

type Entry = { hits: number[]; blockedUntil: number };
const store: Map<string, Entry> = ((globalThis as { __homecomingRateLimit?: Map<string, Entry> }).__homecomingRateLimit ??= new Map());

function entryKey(kind: LimitKind, key: string) {
  return `${kind}:${key}`;
}

// Drops the hits older than the window and an ended block; removes empty entries.
function fresh(kind: LimitKind, key: string, now: number): Entry | undefined {
  const id = entryKey(kind, key);
  const entry = store.get(id);
  if (!entry) return undefined;
  entry.hits = entry.hits.filter((time) => now - time < LIMITS[kind].windowMs);
  if (entry.blockedUntil <= now) entry.blockedUntil = 0;
  if (entry.hits.length === 0 && entry.blockedUntil === 0) {
    store.delete(id);
    return undefined;
  }
  return entry;
}

// Every so often, forget every expired entry, so the map stays small.
let calls = 0;
function sweep(now: number) {
  if (++calls % 200 !== 0) return;
  for (const id of store.keys()) {
    const [kind, ...rest] = id.split(":");
    fresh(kind as LimitKind, rest.join(":"), now);
  }
}

// Seconds until the block ends (for Retry-After), or 0 when not blocked.
export function blockedFor(kind: LimitKind, key: string, now = Date.now()): number {
  const entry = fresh(kind, key, now);
  return entry && entry.blockedUntil > now ? Math.ceil((entry.blockedUntil - now) / 1000) : 0;
}

// Counts one attempt. When it is the `max`-th in the window, the key is blocked from now on.
export function hit(kind: LimitKind, key: string, now = Date.now()): void {
  sweep(now);
  const entry = fresh(kind, key, now) ?? { hits: [], blockedUntil: 0 };
  entry.hits.push(now);
  if (entry.hits.length >= LIMITS[kind].max) {
    entry.blockedUntil = now + LIMITS[kind].blockMs;
    entry.hits = [];
  }
  store.set(entryKey(kind, key), entry);
}

// For limits where every request counts (forgot password, register, Google): refused while
// blocked (not counted), otherwise counted and allowed. Returns the seconds to wait, or 0.
export function consume(kind: LimitKind, key: string, now = Date.now()): number {
  const wait = blockedFor(kind, key, now);
  if (wait > 0) return wait;
  hit(kind, key, now);
  return 0;
}

// A successful login clears its failures.
export function clear(kind: LimitKind, key: string): void {
  store.delete(entryKey(kind, key));
}

// The client's address, read safely behind the reverse proxy (lib/site.ts): the LAST
// X-Forwarded-For entry, the one our proxy wrote, never the first one a client could send.
export { clientIp };

// The key "ip|email" (email trimmed and lowercased; empty if none was sent).
export function ipEmailKey(headers: Headers, email: unknown): string {
  return `${clientIp(headers)}|${typeof email === "string" ? email.trim().toLowerCase() : ""}`;
}

// The API's 429 answer.
export function tooManyResponse(retryAfter: number): Response {
  return Response.json({ error: TOO_MANY }, { status: 429, headers: { "Retry-After": String(retryAfter) } });
}

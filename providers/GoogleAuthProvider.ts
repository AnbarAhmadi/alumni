// Google provider (Week 11, ddd.md Login with Google): the only code that talks to Google.
// OAuth 2.0 authorization-code flow with plain HTTPS (fetch), no library:
//   1. signInUrl: the address of Google's sign-in page, with our client id, redirect address and state.
//   2. exchangeCode: sends the code from the callback to Google's token endpoint and reads the
//      ID token it answers with (sub, email, email_verified, name).
// The ID token comes straight from Google over HTTPS, so (as Google's docs allow) its signature
// isn't checked; its iss, aud and exp are. The code, the tokens and the client secret are
// never logged or put in an error message.

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
const TIMEOUT_MS = 10_000;

export type GoogleProfile = { sub: string; email: string; emailVerified: boolean; name: string };

// A failure while talking to Google. message is short; details (Google's status and error
// text, never the code or a token) go only to the server log.
export class GoogleAuthProviderError extends Error {
  constructor(
    message: string,
    readonly details: string,
  ) {
    super(message);
    this.name = "GoogleAuthProviderError";
  }
}

function settings() {
  return {
    clientId: process.env.GOOGLE_CLIENT_ID?.trim() ?? "",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "",
  };
}

// The names of the missing settings (never their values).
function missingSettings(): string[] {
  const { clientId, clientSecret } = settings();
  const missing: string[] = [];
  if (!clientId) missing.push("GOOGLE_CLIENT_ID");
  if (!clientSecret) missing.push("GOOGLE_CLIENT_SECRET");
  return missing;
}

function signInUrl({ state, redirectUri }: { state: string; redirectUri: string }): string {
  const url = new URL(AUTH_URL);
  url.search = new URLSearchParams({
    client_id: settings().clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  }).toString();
  return url.toString();
}

// The claims of an ID token (a JWT: header.payload.signature, base64url).
function readIdToken(idToken: unknown): Record<string, unknown> {
  const payload = typeof idToken === "string" ? idToken.split(".")[1] : undefined;
  if (!payload) throw new GoogleAuthProviderError("Google sent no ID token.", "The token answer had no id_token.");
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    throw new GoogleAuthProviderError("Google's ID token couldn't be read.", "The id_token payload is not JSON.");
  }
}

async function exchangeCode({ code, redirectUri }: { code: string; redirectUri: string }): Promise<GoogleProfile> {
  const { clientId, clientSecret } = settings();
  let response: Response;
  try {
    response = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    const reason = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    throw new GoogleAuthProviderError("Google couldn't be reached.", `POST ${TOKEN_URL} failed: ${reason}`);
  }

  const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!response.ok || !body) {
    // Google's error answer has only "error" and "error_description": no secret in it.
    const reason = body ? `${body.error ?? ""} ${body.error_description ?? ""}`.trim() : "no JSON body";
    throw new GoogleAuthProviderError("Google refused the sign-in.", `Google answered ${response.status}: ${reason}`);
  }

  const claims = readIdToken(body.id_token);
  const problems: string[] = [];
  if (!ISSUERS.includes(String(claims.iss))) problems.push("iss is not Google");
  if (claims.aud !== clientId) problems.push("aud is not our client id");
  if (typeof claims.exp !== "number" || claims.exp * 1000 <= Date.now()) problems.push("the token has expired");
  if (typeof claims.sub !== "string" || !claims.sub) problems.push("no sub");
  if (typeof claims.email !== "string" || !claims.email) problems.push("no email");
  if (problems.length > 0) throw new GoogleAuthProviderError("Google's ID token isn't valid.", `ID token: ${problems.join(", ")}.`);

  const email = claims.email as string;
  return {
    sub: claims.sub as string,
    email,
    emailVerified: claims.email_verified === true || claims.email_verified === "true",
    name: typeof claims.name === "string" && claims.name.trim() ? claims.name.trim() : email.split("@")[0],
  };
}

export const GoogleAuthProvider = { missingSettings, signInUrl, exchangeCode };

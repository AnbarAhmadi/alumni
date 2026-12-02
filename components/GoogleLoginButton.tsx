// "Log in with Google" (Week 11) under the /login and /register forms: a short "or" line, then
// the outlined secondary button (globals.css .button). A plain <a>, not <Link>: /login/google is
// a route handler that redirects to Google. When Google isn't set up, a plain line says so
// instead of a button that would fail.
type Props = {
  configured: boolean;
  next?: string; // where to go after login (already checked with safeNext)
};

export default function GoogleLoginButton({ configured, next }: Props) {
  const href = next ? `/login/google?next=${encodeURIComponent(next)}` : "/login/google";
  return (
    <div className="or-block">
      <p className="or-line">
        <span>or</span>
      </p>
      {configured ? (
        <a href={href} className="button or-button">
          Log in with Google
        </a>
      ) : (
        <p className="field-hint">Login with Google isn&apos;t set up yet.</p>
      )}
    </div>
  );
}

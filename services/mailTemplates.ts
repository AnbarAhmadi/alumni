// The look of every mail (Week 11): a plain-text part and a small HTML part. Email clients
// ignore stylesheets and CSS variables, so the HTML uses inline styles with the BRAND.md
// colours written out (this is the one place outside globals.css where they are).
// Everything typed by a person is HTML-escaped.

const BRAND = {
  paper: "#F6F4EE",
  ink: "#162033",
  action: "#2F5D50",
  accent: "#D9A441",
  muted: "#505868", // ink mixed 70% with paper, as --color-muted
  line: "#DCDBD8", // ink mixed 15% with paper, as --color-line
};
const SERIF = "'Source Serif 4', Georgia, 'Times New Roman', serif";
const SANS = "Inter, Arial, Helvetica, sans-serif";

export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export type MailContent = {
  heading: string;
  paragraphs: string[]; // plain text; line breaks inside a paragraph are kept
  appUrl: string; // the link to the site at the bottom
  link?: { href: string; label: string }; // one button, e.g. the reset link (Week 11)
  note?: string; // small print above the footer
};

export function renderMail({ heading, paragraphs, appUrl, link, note }: MailContent): { text: string; html: string } {
  const text = [
    "Homecoming",
    "",
    heading,
    "",
    ...paragraphs.flatMap((p) => [p, ""]),
    ...(link ? [`${link.label}: ${link.href}`, ""] : []),
    ...(note ? [note, ""] : []),
    "--",
    "Homecoming · where our graduates are now",
    appUrl,
  ].join("\n");

  const body = paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 16px;font-family:${SANS};font-size:16px;line-height:1.5;color:${BRAND.ink};">` +
        `${escapeHtml(p).replaceAll("\n", "<br>")}</p>`,
    )
    .join("");

  // A "bulletproof" button: a link with padding, so it works without images or CSS support.
  const button = link
    ? `<p style="margin:0 0 24px;"><a href="${escapeHtml(link.href)}" style="display:inline-block;padding:8px 16px;border-radius:8px;` +
      `background:${BRAND.action};color:${BRAND.paper};font-family:${SANS};font-size:16px;font-weight:600;text-decoration:none;">` +
      `${escapeHtml(link.label)}</a></p>` +
      `<p style="margin:0 0 16px;font-family:${SANS};font-size:14px;line-height:1.5;color:${BRAND.muted};word-break:break-all;">` +
      `Or copy this address: ${escapeHtml(link.href)}</p>`
    : "";

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(heading)}</title></head>
<body style="margin:0;padding:0;background:${BRAND.paper};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.paper};">
<tr><td align="center" style="padding:40px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
<tr><td style="padding:0 0 24px;font-family:${SERIF};font-size:28px;font-weight:600;color:${BRAND.ink};">Homecoming</td></tr>
<tr><td style="padding:24px;border:1px solid ${BRAND.line};border-top:4px solid ${BRAND.accent};border-radius:8px;background:#FFFFFF;">
<h1 style="margin:0 0 16px;font-family:${SERIF};font-size:20px;font-weight:600;color:${BRAND.ink};">${escapeHtml(heading)}</h1>
${body}${button}${note ? `<p style="margin:0;font-family:${SANS};font-size:14px;line-height:1.5;color:${BRAND.muted};">${escapeHtml(note)}</p>` : ""}
</td></tr>
<tr><td style="padding:24px 0 0;font-family:${SANS};font-size:14px;color:${BRAND.muted};">
Homecoming · where our graduates are now<br>
<a href="${escapeHtml(appUrl)}" style="color:${BRAND.action};font-weight:500;">${escapeHtml(appUrl)}</a>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  return { text, html };
}

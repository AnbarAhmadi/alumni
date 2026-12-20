// The look of every mail (Week 11): a plain-text part and a small HTML part. Email clients
// ignore stylesheets and CSS variables, so the HTML uses inline styles with the BRAND.md
// colours written out (this is the one place outside globals.css where they are).
// Week 12: burgundy (--brand #550001 in globals.css). Mail clients have no :hover, so the
// hover shade (#3D0001) and the tint (#F5E6E7) of the site are not used here.
// Everything typed by a person is HTML-escaped.

const BRAND = {
  page: "#F9F8F6", // page background
  surface: "#FFFFFF", // the card
  text: "#171417", // body text (18.28:1 on white)
  navy: "#550001", // the wordmark, headings and the button (white on it 15.14:1)
  accent: "#550001", // links and the card's top bar (15.14:1 on white)
  muted: "#686868", // small print (5.57:1 on white)
  line: "#F0E9E1", // the card border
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
    "Alumnest",
    "",
    heading,
    "",
    ...paragraphs.flatMap((p) => [p, ""]),
    ...(link ? [`${link.label}: ${link.href}`, ""] : []),
    ...(note ? [note, ""] : []),
    "--",
    "Alumnest · Stay connected after graduation",
    appUrl,
  ].join("\n");

  const body = paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 16px;font-family:${SANS};font-size:16px;line-height:1.5;color:${BRAND.text};">` +
        `${escapeHtml(p).replaceAll("\n", "<br>")}</p>`,
    )
    .join("");

  // A "bulletproof" button: a link with padding, so it works without images or CSS support.
  const button = link
    ? `<p style="margin:0 0 24px;"><a href="${escapeHtml(link.href)}" style="display:inline-block;padding:10px 24px;border-radius:999px;` +
      `background:${BRAND.navy};color:${BRAND.surface};font-family:${SANS};font-size:16px;font-weight:600;text-decoration:none;">` +
      `${escapeHtml(link.label)}</a></p>` +
      `<p style="margin:0 0 16px;font-family:${SANS};font-size:14px;line-height:1.5;color:${BRAND.muted};word-break:break-all;">` +
      `Or copy this address: ${escapeHtml(link.href)}</p>`
    : "";

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(heading)}</title></head>
<body style="margin:0;padding:0;background:${BRAND.page};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.page};">
<tr><td align="center" style="padding:40px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
<tr><td style="padding:0 0 24px;font-family:${SERIF};font-size:28px;font-weight:400;letter-spacing:-0.02em;color:${BRAND.navy};">Alumnest</td></tr>
<tr><td style="padding:24px;border:1px solid ${BRAND.line};border-top:4px solid ${BRAND.accent};border-radius:12px;background:${BRAND.surface};">
<h1 style="margin:0 0 16px;font-family:${SERIF};font-size:22px;font-weight:400;letter-spacing:-0.02em;color:${BRAND.navy};">${escapeHtml(heading)}</h1>
${body}${button}${note ? `<p style="margin:0;font-family:${SANS};font-size:14px;line-height:1.5;color:${BRAND.muted};">${escapeHtml(note)}</p>` : ""}
</td></tr>
<tr><td style="padding:24px 0 0;font-family:${SANS};font-size:14px;color:${BRAND.muted};">
Alumnest · Stay connected after graduation<br>
<a href="${escapeHtml(appUrl)}" style="color:${BRAND.accent};font-weight:500;">${escapeHtml(appUrl)}</a>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  return { text, html };
}

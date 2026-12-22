# Design

How the pages of **Alumnest** are laid out and styled (Week 9; restyled in Week 11 as "bright editorial"). The brand itself (name, colours, fonts, shape and voice) is in [BRAND.md](BRAND.md). This file says how to use it on the pages. Every page uses it. Screenshots of the current look are in [docs/design/](docs/design/).

Back to [README.md](README.md)

---

## References

**Colours, fonts and voice come from [BRAND.md](BRAND.md) only, never from the references.** We take only structure from the references: layout, spacing, the shape of a table, and how an empty state is built. We take no colours, fonts, logos, copy or illustrations from them.

We looked at [awesome-design-md](https://github.com/VoltAgent/awesome-design-md), 83 sites with a DESIGN.md each, and at [Refero Styles](https://styles.refero.design). We read the DESIGN.md of the sites that fit a clean, readable, table-and-profile-heavy directory: Notion, Mercury, Cal.com, Airtable, Linear, Stripe, Supabase, PostHog and Intercom. We kept three:

| | Site | DESIGN.md we read | What we take |
| --- | --- | --- | --- |
| **ref-1: layout, spacing, rhythm** (primary reference) | Cal.com | [getdesign.md/cal/design-md](https://getdesign.md/cal/design-md) | One centred column of about 1200px, a 4px base unit, 24px gutters, and cards 3-up, then 2-up, then 1-up. Whitespace is "generous but not excessive", and lists are "never densely packed". |
| **ref-2: the table** | Mercury | [getdesign.md/mercury/design-md](https://getdesign.md/mercury/design-md) | Data table cells: a small, medium-weight header label (14px, weight 500), body text at the normal size (16px), a 12px × 16px cell padding (8px × 16px on our scale) and a 1px rule between rows. |
| **ref-3: the empty state** | Notion | [getdesign.md/notion/design-md](https://getdesign.md/notion/design-md) | The empty-state card: a soft framed area with large padding (32px; 40px on our scale) and a short caption. Notion gives no copy for it, so the words come from BRAND.md's Voice. |

**Dropped:**

| Site | DESIGN.md | Why we dropped it |
| --- | --- | --- |
| Airtable | [getdesign.md/airtable/design-md](https://getdesign.md/airtable/design-md) | Its only table is the pricing comparison, and its 96px "editorial bands" are made for marketing pages, not a directory. No empty state. |
| Linear | [getdesign.md/linear.app/design-md](https://getdesign.md/linear.app/design-md) | Its layout is built on a dark canvas ("the dark canvas IS the whitespace"). No table and no empty state. |

The other four (Stripe, Supabase, PostHog, Intercom) have no table or empty-state component in their DESIGN.md. Stripe only adds tabular numbers for money tables.

**Primary reference for layout: ref-1, Cal.com.** Where the references disagree on layout, Cal.com wins. Where a reference disagrees with BRAND.md, BRAND.md wins. Every number is rounded to the BRAND.md scale (radius 12, spacing 4 · 8 · 16 · 24 · 40 · 64 · 128, no shadows).

---

## Tokens

This block is at the top of `app/globals.css`. The values come from [BRAND.md](BRAND.md). The fonts are loaded with `next/font/google` in `app/layout.tsx`, which sets `--font-source-serif-4` and `--font-inter` on `<html>` (subsets `latin` and `latin-ext`, for Turkish letters).

```css
:root {
  /* The brand colour, defined once (Week 12: burgundy instead of blue). Everything below
     that was blue uses these through --color-navy, --color-accent and --color-pale. */
  --brand: #550001;               /* burgundy: headings, buttons, links, the footer, focus rings */
  --brand-hover: #3D0001;         /* a darker burgundy for hover */
  --brand-tint: #F5E6E7;          /* a light burgundy tint for soft backgrounds (the label pill, notices) */

  /* Colour (BRAND.md). Contrast ratios are WCAG 2.1, against the background named. */
  --color-page: #F9F8F6;          /* page background (under a faint grain) */
  --color-surface: #FFFFFF;       /* cards, the header, inputs, tables */
  --color-pale: var(--brand-tint); /* pale panels, badges, notices, soft highlights */
  --color-text: #171417;          /* body text: 17.22:1 on page, 18.28:1 on white, 15.44:1 on pale */
  --color-navy: var(--brand);     /* headings, primary buttons, footer, dark feature cards: 14.3:1 on page; white on it 15.2:1 */
  --color-accent: var(--brand);   /* links, the current menu item, selected items, focus rings: 14.3:1 on page, 15.2:1 on white */
  --color-accent-hover: var(--brand-hover); /* buttons and the sign-up pill while hovered: white on it 17.5:1 */
  --color-secondary: #222222;     /* secondary text (leads, card text): 14.99:1 on page */
  --color-muted: #686868;         /* muted text (hints, meta, table headers): 5.25:1 on page, 5.57:1 on white, 4.61:1 on the brand tint */
  --color-placeholder: #969696;   /* input placeholders only: 2.96:1 on white (below AA; never for real text) */
  --color-line: #F0E9E1;          /* dividers and card borders (decoration only) */
  --color-input-border: #8A8A8A;  /* input borders: 3.45:1 on white (non-text, at least 3:1) */
  --color-disabled: #CCCCCC;      /* disabled controls */
  --color-danger: #B3261E;        /* delete buttons and error messages: 6.16:1 on page, 6.54:1 on white */
  --color-on-dark: #FFFFFF;       /* text and focus rings on navy */

  /* The frosted header: translucent white, mixed from the surface colour (not a new colour). */
  --color-frost: color-mix(in srgb, var(--color-surface) 78%, transparent);

  /* A faint grain on the page background: grey SVG noise at low opacity. */
  --grain: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.045'/%3E%3C/svg%3E");

  /* Type (BRAND.md). The font files are loaded by next/font in app/layout.tsx,
     which sets --font-source-serif-4 and --font-inter on <html>. */
  --font-heading: var(--font-source-serif-4), Georgia, serif;
  --font-body: var(--font-inter), system-ui, sans-serif;
  --font-size-hero: 48px;   /* the homepage headline */
  --font-size-h1: 36px;     /* page titles and homepage sections */
  --font-size-h2: 28px;     /* section headings on app pages */
  --font-size-h3: 20px;     /* smaller headings, card titles */
  --font-size-body: 16px;   /* normal text and the navigation */
  --font-size-small: 14px;  /* table headers, hints, small print */
  --heading-tracking: -0.02em; /* tight letter-spacing on serif headings */

  /* Shape (BRAND.md) */
  --radius: 12px;           /* cards, buttons, inputs, tables */
  --radius-pill: 999px;     /* the sign-up button and tags (badges) */
  --radius-image: 20px;     /* images inside feature cards */
  --radius-feature: 40px;   /* large pale feature cards */
  --radius-header: 30px;    /* the floating header */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 16px;
  --space-4: 24px;
  --space-5: 40px;
  --space-6: 64px;
  --space-7: 128px;
  --section-gap: var(--space-7); /* between homepage sections; --space-6 on phones */

  /* Motion (BRAND.md) */
  --motion-fast: 150ms;     /* hover and press */
  --motion-base: 250ms;     /* cards and rows entering, link underline, count-up */
  --motion-slow: 300ms;     /* page entrance only */
  --motion-stagger: 50ms;   /* the gap between cards or rows entering, at most 6 steps */
  --ease: ease-out;

  /* Layout (DESIGN.md ref-1) */
  --content-width: 1200px;

  /* Sizes (DESIGN.md) */
  --reading-width: 760px;     /* text-heavy pages and detail pages: about 75 characters per line */
  --form-width: 560px;        /* every form */
  --avatar-size: 80px;        /* the initials avatar */
  --avatar-size-small: 64px;  /* the initials avatar on phones */
  --hero-title-width: 14em;   /* the hero heading wraps before it gets too long */
  --hero-text-width: 36em;    /* the hero line */
  --facts-column-min: 200px;  /* the profile's label / value columns */
  --blur: 14px;               /* the frosted header */
}

@media (max-width: 767px) {
  :root {
    --section-gap: var(--space-6);
    --font-size-hero: 36px;
    --font-size-h1: 28px;
  }
}
```

---

## Rules for the pages

1. **One layout.** `app/layout.tsx` wraps every page: the development banner, the floating frosted header (inset from the screen edges, `--color-frost` with a `--blur` backdrop blur, a 1px `--color-line` border and `--radius-header`; sticky from 768px, it scrolls away on phones), one centred column (`max-width: var(--content-width)`), and the dense footer in burgundy (`--color-navy`) with white text and tint links (the wordmark "Alumnest" and promise, Explore and Help link lists, the copyright line). The header has the university logo, the three-line wordmark with a Beta pill, the pages ("Register" is a burgundy pill), the TR | EN switch and, logged in, the user's name as a dropdown (`components/AccountMenu.tsx`, a `<details>` with a chevron opening My profile, My applications and Log out in a flat white panel with a 1px `--color-line` border and `--radius`, no shadow). Below 1024px the navigation moves into a drawer (`components/MobileMenu.tsx`). Pages fill the column; they never add their own header, footer or page background. A band may span the full width: `<main>` is a grid with a centred content track, and a direct child with the class `full-bleed` spans the whole width while its content stays aligned in a `.column`.
2. **One main stylesheet.** Shared styles live in `app/globals.css`. Exceptions since Week 12: the header, the hero slideshow and the development banner keep their own CSS in their component, the job filters use a CSS module, and a few elements use inline `style`.
3. **Colours as `var(--...)`.** New colours go in `:root`. Current exceptions: `services/mailTemplates.ts` (mails need inline styles, so it writes out the same values), the rose `#E8737B`, the header's `#111`, the banner's `#550001` and white, and the hero overlay's black.
4. **Spacing, radius and fonts only as `var(--...)`.** Margins, paddings and gaps use `--space-1` to `--space-7`; corners use `--radius` (12), `--radius-pill`, `--radius-image`, `--radius-feature` or `--radius-header`; text uses the two font families and the six sizes. Headings are Source Serif 4 at weight 400 with `--heading-tracking`. There is no `box-shadow` anywhere: thin borders instead. The page background is `--grain` over `--color-page`.
5. **Layout (ref-1).** Sections on app pages are separated by `--space-5`; homepage sections by `--section-gap` (128px, 64px on phones). The homepage: a full-width hero over crossfading campus photos with a dark overlay and a network of dots (a label, the serif headline with a rotating word, one line, a filled white button and an outlined one), the three numbers, two-column feature sections (`.feature`: text left, a `.feature-card` right with `--radius-feature`, tint or `.dark` burgundy; one column below 900px), and a full-width FAQ (`.faq-list` of `<details>` rows divided by 1px lines, no cards). Card grids go 3-up, then 2-up below 1024px, then 1-up below 768px, with a `--space-4` gap.
6. **Tables (ref-2).** Header labels use `--font-size-small` at weight 500 in `--color-muted`; cells use `--font-size-body` with a padding of `var(--space-2) var(--space-3)`; rows are separated by a 1px `--color-line` rule; the table sits on `--color-surface` in a bordered `.table-wrap`. No zebra stripes and no row shadows. Every table row gets the `--color-page` background under the pointer. The Edit and Delete buttons in `.actions` are inline, so the cell stays a table cell.
7. **Empty states (ref-3).** When a list has no rows, show one framed area where the list would be: a 1px dashed `--color-input-border` border on `--color-surface`, `--radius`, `--space-5` padding, one sentence and at most one action, worded as in BRAND.md ("No postings yet. Post the first one."). Always through `components/EmptyState.tsx` (the action is optional). An empty state is never used for an error message: that is a `.notice`.
8. **Words from BRAND.md.** Labels, headings and messages follow BRAND.md's Voice.
9. **Motion (BRAND.md).** Durations and easing only as `var(--motion-*)` and `var(--ease)`. Only `opacity`, `translate`/`transform` and colours move, so nothing shifts the layout. Page entrance: the content of `<main>` fades in and rises `--space-2` (8px) over `--motion-slow`. List entrance: `.grid` and `.card-list` items and table rows enter `--motion-stagger` apart, at most 6 steps. Hover: link cards lift 2px and their border turns `--color-accent`; text links in navigation and cards get an underline that slides in; buttons change colour. Press: buttons scale to 0.98. The homepage numbers count up once (`components/CountUp.tsx`; the final number is in the HTML, so it shows without JavaScript). Every animation and transition sits inside `@media (prefers-reduced-motion: no-preference)`, so people who ask for reduced motion get none: colours change instantly. Nothing loops, except in the homepage hero (Week 12): the photo crossfade, the rotating word and the drifting network, all still under reduced motion.
10. **One of each component.** One card: `.card`, with `.card-title` (an h2 or h3 at 20px) and `.card-text` (14px, secondary); `.card.is-new` marks a just-added item. Buttons: `.button` (white, burgundy border and text), `.button.primary` (burgundy, white text), `.button.danger`, `.button.pill`; one hover for every button: it fills with `--color-accent-hover`, with white text (danger fills with `--color-danger`); disabled buttons are `--color-disabled`. Tags (`.badge`, `.eyebrow`) are tint pills with burgundy text. One standalone link style: `.text-link` (14px, weight 500), with `.page-back` around the back link at the top of a page. One table: `.table` in a `.table-wrap`. One form width: `--form-width`. One empty state: `EmptyState`. One notice style for messages: `.notice` (pale, with an accent or danger bar on the left). One section-heading style: `h2.section-title`. Repeated widths are variables (`--reading-width`, `--form-width`, the avatar and hero sizes); only tiny values such as the 2px focus outline are written directly.

---

## What changes when this is applied

The Week 9 entries below are kept as history; the Week 11 entry replaces their colours and shapes, and the Week 12 entry replaces the colours again.

**Done (Week 9, task 6a):** `app/globals.css` is built from the tokens above. The old variables (`--navy`, `--navy-light`, `--gold`, `--bg`, `--card`, `--text`, `--muted`, `--border`), the 17 hard-coded colours, the 6, 10 and 999px radii, the hover shadow and the hero gradient are gone. `app/layout.tsx` is the one layout (the wordmark "Alumnest", the navigation, one centred column and the footer), loads the fonts, and the homepage is redesigned. The pages no longer have their own `<main className="container">`.

**Done (Week 9, task 6b):** the homepage is livelier: a full-width hero band in `--color-action` with paper text and two buttons (filled paper, outlined paper), a stats strip with real counts from the database (users, announcements, job postings), the 3 newest announcements and job postings, and one "Coming soon" line. The navigation shows only Home, About, Users and Announcements, and the footer is `--color-ink` with paper text.

**Done (Week 9, task 6c):** the announcements pages are redesigned: cards newest first with a date badge, a 2-line preview and "Read more"; a dashed empty state; a reading-width details page; forms with labels above the fields and errors under them. The inline styles in `AnnouncementForm.tsx` (with `#b42318`) and `AnnouncementDetails.tsx` are gone, and the page titles end in "| Alumnest".

**Done (Week 9, task 6e):** the users pages and About are redesigned: a users table (name as a link, email, school, alumni badge, graduation year) with row hover and a 1px row rule; a profile with an initials avatar on `--color-highlight`, the name in large serif and a job postings table; forms with labels above the fields and errors under them; and a short About page in the BRAND.md voice. The alumni status is read-only on these pages (`UserModel.getAllWithStatus` and `getProfile` through `UserDirectoryController`); the API and the forms still don't use it.

**Done (Week 9, task 6f):** designed 404 and 500 pages (`app/not-found.tsx`, `app/error.tsx`, `app/global-error.tsx`, sharing `components/StatusPage.tsx`): the status code in the largest heading size (40px; BRAND.md has no bigger size) with a small accent bar, one plain line, and the actions. The 500 page never shows the error message, a digest or a stack trace.


**Done (Week 9, task 7, the audit):** one of each component (rule 10); "users" everywhere in the pages; plain form errors ("Full name is required.") while the API keeps its messages; "No postings yet." without an invitation; a count line on the announcements page; "Edit user" and "Edit announcement"; the profile at reading width; every browser tab titled "X | Alumnest" (404, 500 and Swagger included); the shared header and footer also on the `global-error` page; the size variables above; and the unused `UserController.index` and `showWithJobs` removed.

Every page now follows this design.

**Done (Week 11, "bright editorial"):** a new look over the same pages, with no logic changes. New colours (BRAND.md) replace the green, gold, paper and ink everywhere, mails and error pages included; headlines are Source Serif 4 at weight 400 with tight tracking (48px hero, 36px sections); radius 12 (pills for the sign-up button and tags, 40px feature cards, a 30px floating frosted header); a faint grain on the page background; thin borders and no shadows. The homepage is rebuilt as a centred hero, three two-column feature sections (the numbers, the latest announcements, the latest job postings on a navy card) and a FAQ with divider rows; the footer is dense (Explore and Help links). App pages (admin, forms, tables) keep their layout with the same colours, fonts and radii, lighter and flatter. Motion, reduced motion, focus styles, roles and navigation are unchanged. New screenshots are in [docs/design/](docs/design/).

**Done (Week 12):** burgundy `#550001` replaces navy and blue through the `--brand` tokens (mails included); muted text is `#686868`; a new homepage hero with campus photos; the university logo and three-line wordmark; the TR | EN switch, the mobile drawer, the job filters, the development banner and the Beta pill.

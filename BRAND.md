# Brand kit

The brand of Alumnest (Week 9; restyled in Week 11 as "bright editorial"). Every page of the site uses it, through the rules in [DESIGN.md](DESIGN.md). Screenshots from before and after the change are in [docs/design/](docs/design/).

Back to [README.md](README.md)

---

## Name and promise

**Alumnest** · Stay connected after graduation

---

## Look: "bright editorial" (Week 11)

Airy and mostly flat: a warm off-white page with a faint grain, white cards with thin borders instead of shadows, burgundy serif headlines, and the same burgundy for everything you can act on (Week 12; before that navy and blue).

---

## Colour

The values are the tokens at the top of `app/globals.css`. One brand colour, burgundy, since Week 12.

| Name | Hex | Token | What it is for |
| --- | --- | --- | --- |
| Burgundy | `#550001` | `--brand` (also `--color-navy` and `--color-accent`, names kept from Week 11) | Headings, primary buttons, links, the current or selected item, focus rings, the footer, dark feature cards, the development banner |
| Burgundy dark | `#3D0001` | `--brand-hover`, `--color-accent-hover` | The hover of every button |
| Burgundy tint | `#F5E6E7` | `--brand-tint`, `--color-pale` | Pale panels, badges (tags), notices, soft highlights, footer links |
| Page | `#F9F8F6` | `--color-page` | Page background, under a faint grain (grey SVG noise at about 4.5% opacity) |
| Surface | `#FFFFFF` | `--color-surface`, `--color-on-dark` | Cards, the header, inputs, tables; text on burgundy and on the hero photo |
| Text | `#171417` | `--color-text` | Body text |
| Secondary | `#222222` | `--color-secondary` | Secondary text: leads, card text, answers |
| Muted | `#686868` | `--color-muted` | Hints, dates, table headers, "or" |
| Placeholder | `#969696` | `--color-placeholder` | Input placeholders only |
| Line | `#F0E9E1` | `--color-line` | Dividers and card borders (decoration only) |
| Input border | `#8A8A8A` | `--color-input-border` | Borders of inputs, selects and the empty state |
| Disabled | `#CCCCCC` | `--color-disabled` | Disabled buttons and inputs |
| Danger | `#B3261E` | `--color-danger` | Delete buttons and error messages |

Outside the tokens there are three more: **Rose** `#E8737B` (the Beta pill and the alumni dots of the hero network), `#111111` (header text) and black (the overlay on the hero photos). The old navy, blue, green, gold, paper and ink colours are no longer used.

Contrast (WCAG 2.1; normal text needs at least 4.5:1, large text and UI borders 3:1):

| Pair | Ratio | Use |
| --- | --- | --- |
| Text on page / white / tint | 17.22 / 18.28 / 15.11 | All body text |
| Burgundy on page / white / tint | 14.27 / 15.14 / 12.52 | Headings, links, the secondary button, tags |
| White on burgundy | 15.14 | Primary buttons, the footer, dark feature cards, the banner |
| Tint on burgundy | 12.52 | Footer links and small print |
| White on burgundy dark | 17.52 | Every button on hover |
| Secondary on page / white | 14.99 / 15.91 | Leads and card text |
| Muted on page / white / tint | 5.25 / 5.57 / 4.61 | Hints, dates, table headers |
| Danger on page / white | 6.16 / 6.54 | Errors and delete buttons |
| Header text `#111111` on page / white | 17.79 / 18.88 | The header |
| Input border on white | 3.45 | Input outlines (non-text, at least 3:1) |
| Placeholder on white | **2.96** | **Below AA.** Placeholders only, never the only label or hint (every field has a label above it) |
| Rose on white / page | **2.93 / 2.76** | **Below AA.** The Beta pill has this problem on light pages |
| Rose on burgundy | 5.17 | Passes |
| Muted on burgundy | 2.72 | **Never.** On burgundy, text and focus rings are white or tint |
| Line on page | 1.13 | Decoration only, never the only edge of a control |

---

## Type

| Role | Font | Weight | Sizes (px) |
| --- | --- | --- | --- |
| Headlines | Source Serif 4 | 400, letter-spacing −0.02em | 48 (hero) · 36 (page titles and homepage sections) · 28 (sections on app pages) · 20 (card titles) |
| Everything else | Inter | 400, 500 for labels, 600 for the current menu item | 16 (body and navigation) · 14 (small print) |

On phones (below 768px) the hero is 36 and page titles 28.

---

## Shape

- **Radius:** 12 px on cards, buttons, inputs and tables; a pill (full radius) for the sign-up button ("Register", "Create account") and tags; 20 px for images inside feature cards; 40 px for large pale feature cards; 30 px for the floating header.
- **Spacing:** 4 · 8 · 16 · 24 · 40 · 64 · 128 px. Homepage sections are 128 px apart (64 px on phones).
- **No shadows.** Thin 1 px borders instead.
- **Header (Week 11):** the floating frosted bar holds the wordmark, the page links and, when logged in, the user's name as a small 12 px-radius button with a chevron. It opens a flat white menu (1 px border, 12 px radius, no shadow) with My profile, My applications and Log out. The role badge is not in the header; it sits next to the name on My profile.

---

## Voice

Plain, specific and calm. Say what the page does and what to do next.

| We say | We never say |
| --- | --- |
| "Find a graduate" | "Unlock your network" |
| "No postings yet. Post the first one." | "Oops! Nothing here." |

---

## Mark

The header shows the Istanbul University logo (`public/iu-logo.png`) beside a three-line wordmark, **ISTANBUL / UNIVERSITY / ALUMNI** (Source Serif 4 bold and regular, then Inter), with a small rose "Beta" pill. "ALUMNI" is burgundy, and the whole mark turns white over the hero photo. The footer shows the word **Alumnest** in Source Serif 4, white on burgundy. The product name in titles and mails stays Alumnest.

---

## Motion

Motion is subtle. It helps the eye follow what changed and never gets in the way.

| Name | Duration | Used for |
| --- | --- | --- |
| Fast | 150 ms | Hover and press: colour changes, the card lift, the button press |
| Base | 250 ms | Cards and list rows entering, the link underline, the count-up of the homepage numbers |
| Slow | 300 ms | The page entrance only |

- **Easing:** one curve, ease-out.
- **What may move:**
  - **Page entrance:** the content fades in and rises 8 px.
  - **Hover and press:** a card lifts 2 px, a link's underline slides in, and a button changes colour and shrinks to 98% while it is pressed.
  - **List entrance:** cards and table rows appear one after another, 50 ms apart, in at most 6 steps. The numbers on the homepage count up once when they first appear.
- **Never:** nothing shifts the layout and there are no box shadows. The grain is a still image. Outside the homepage hero, nothing loops or moves on its own once the page has settled.
- **The homepage hero (Week 12)** is the exception: the campus photos crossfade with a slow zoom, the headline's last word rotates, and the network dots drift with a soft glow.
- **Reduced motion:** people who ask their system for less motion (`prefers-reduced-motion: reduce`) get no movement at all. Colours still change, instantly.


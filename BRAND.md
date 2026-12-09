# Brand kit

The brand of Homecoming (Week 9; restyled in Week 11 as "bright editorial"). Every page of the site uses it, through the rules in [DESIGN.md](DESIGN.md). Screenshots from before and after the change are in [docs/design/](docs/design/).

Back to [README.md](README.md)

---

## Name and promise

**Homecoming** · where our graduates are now

---

## Look: "bright editorial" (Week 11)

Airy and mostly flat: a warm off-white page with a faint grain, white cards with thin borders instead of shadows, navy serif headlines, and one blue accent for everything you can act on.

---

## Colour

| Name | Hex | What it is for |
| --- | --- | --- |
| Page | `#F9F8F6` | Page background, under a faint grain (grey SVG noise at about 4.5% opacity) |
| Surface | `#FFFFFF` | Cards, the header, inputs and tables |
| Pale | `#EAEBF8` | Pale panels, badges (tags), notices, soft highlights, large feature cards |
| Text | `#171417` | Body text |
| Navy | `#13426F` | Headings, primary buttons, the footer and dark feature cards |
| Accent | `#0254A5` | Links, the current or selected item, focus rings, the hover of every button |
| Secondary | `#222222` | Secondary text: leads, card text, answers |
| Muted | `#6B6B6B` | Muted text: hints, dates, table headers, "or" |
| Placeholder | `#969696` | Input placeholders only |
| Line | `#F0E9E1` | Dividers and card borders (decoration only) |
| Input border | `#8A8A8A` | Borders of inputs, selects and the empty state |
| Disabled | `#CCCCCC` | Disabled buttons and inputs |
| Danger | `#B3261E` | Delete buttons and error messages |

No other colours are used. The old green, gold, paper and ink colours of Week 9 are gone everywhere (pages, error pages and mails).

Contrast (WCAG 2.1; normal text needs at least 4.5:1, large text and UI borders 3:1):

| Pair | Ratio | Use |
| --- | --- | --- |
| Text on page / white / pale | 17.22 / 18.28 / 15.44 | All body text |
| Navy on page / white / pale | 9.72 / 10.31 / 8.71 | Headings, the secondary button, tags |
| White on navy | 10.31 | Primary buttons, the footer, dark feature cards |
| Pale on navy | 8.71 | Footer links and small print |
| Accent on page / white / pale | 7.03 / 7.46 / 6.30 | Links and the current menu item |
| White on accent | 7.46 | Every button on hover |
| Secondary on page / white | 14.99 / 15.91 | Leads and card text |
| Muted on page / white | 5.02 / 5.33 | Hints, dates, table headers |
| Muted on pale | **4.50** | Just at the AA limit: avoid muted text on pale panels; use secondary there |
| Danger on page / white | 6.16 / 6.54 | Errors and delete buttons |
| Input border on white | 3.45 | Input outlines (non-text, at least 3:1) |
| Placeholder on white | **2.96** | **Below AA.** Placeholders only, never the only label or hint (every field has a label above it) |
| Accent or muted on navy | 1.38 / 1.93 | **Never.** On navy, text and focus rings are white or pale |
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

The wordmark is the word **Homecoming**, set in the heading font (Source Serif 4, weight 400) in navy (white in the footer). There is no separate logo or icon.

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
- **Never:** nothing loops, nothing moves on its own once the page has settled, nothing shifts the layout, and there are no shadows. The grain is a still image.
- **Reduced motion:** people who ask their system for less motion (`prefers-reduced-motion: reduce`) get no movement at all. Colours still change, instantly.


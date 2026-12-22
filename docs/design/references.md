# References

**Colours, fonts and voice come from [BRAND.md](../../BRAND.md) only, never from the references.** We take only structure from the references: layout, spacing, the shape of a table, and how an empty state is built. We take no colours, fonts, logos, copy or illustrations from them.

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

From [DESIGN.md](../../DESIGN.md). One file per reference: [ref-1](refs/ref-1.md), [ref-2](refs/ref-2.md), [ref-3](refs/ref-3.md).

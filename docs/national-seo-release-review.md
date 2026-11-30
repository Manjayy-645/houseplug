# National SEO release review — updated 30 November 2026

## Readiness

| Check | Result | Evidence or action |
| --- | --- | --- |
| Existing listing and WhatsApp routes preserved | PASS | SEO routes reuse existing listing cards and link to unchanged `/listing/[id]`; direct WhatsApp E2E checks run. |
| Agent availability can qualify SEO pages without cost review | PASS | SEO counts current agent-supplied availability on active, contactable listings; no financial-review fields are used. |
| Location URLs, canonicals and sitemap use the same threshold | PASS | Dynamic pages and sitemap call the same location snapshot and qualification predicates. |
| Preview pages protected | PASS | Preview robots disallows crawling and Vercel preview responses set `X-Robots-Tag: noindex`. |
| Production host | PASS | Canonicals and sitemap use `https://www.houseplug.ng`. |
| Live location activation | FAIL | A 30 November read-only check found 68 active advertised UNIPORT rows and two RSU rows, with zero current agent availability updates. No records were changed. |
| New-campus editorial approval | FAIL | RSU, IAUE, KenPoly and all campuses outside Rivers are intentionally unpublished. |
| Full area normalization | FAIL | Ten active rows have area labels outside the three approved UNIPORT neighbourhoods; human review is needed. |

The code path for a database fetch error is fail closed: it sets the eligible count to zero, excludes the location from the snapshot and sitemap, and emits noindex metadata. A unit test covers the error flag; a live database outage was not induced. The sitemap route is dynamic, and the disposable browser test observes URL insertion at two agent-updated rooms with incomplete costs, then removal after unpublication and expiry on subsequent requests.

These FAIL entries block location-page indexing, not the existing browse and direct-contact product. Review the latest CI run and screenshot artifact before merging.

## Initial university decisions

| University | Active advertised rows | Approved editorial | Currently qualifying rows | Initial result |
| --- | ---: | --- | ---: | --- |
| UNIPORT | 68 | Yes | 0 | Page available, `noindex`; absent from sitemap. Requires two active, contactable rooms with current agent availability updates. |
| RSU | 2 | No | 0 | New university route 404; legacy campus route remains noindex. |
| IAUE | 0 | No | 0 | New route 404; legacy campus route remains noindex. |
| KenPoly | 0 | No | 0 | New route 404; legacy campus route remains noindex. |
| UNILAG, LASU, YABATECH, UI, OAU, UNN, UNIBEN, ABU | 0 | No | 0 | New routes 404; no sitemap entries. |

Approved UNIPORT neighbourhoods Aluu, Choba and Alakahia each have zero currently qualifying rows and remain noindex. Rivers has zero qualifying universities and remains noindex. The national page has zero qualifying states and remains noindex. Counts are a read-only snapshot, so they must be checked again at release time.

## Reconfirmation operations

1. The agent or landlord checks their room's availability, then uses **Confirm availability (14 days)** on their own approved listing. The server authenticates the role and owner; the database RPC writes `last_confirmed_at` and `availability_expires_at`. This is an advertiser statement, not an inspection or independent check.
2. The owner corrects stale rent, area and other listing details through the existing edit form. Material edits return the listing to moderation. Optional cost-review records remain stored and do not control SEO indexing.
3. The dashboard shows whether availability is current and whether the listing has a WhatsApp contact. No recurring fee form or HousePlug financial review is required for routine SEO activation.
4. Once two listings on an approved campus are active, contactable and have current agent availability updates, the university route can index at request time. A neighbourhood additionally needs two such listings in the exact recorded area.
5. Check page robots, canonical and sitemap after activation or expiry. Do not change dates manually or present an agent statement as an independent property check.

The existing admin review page remains available for moderation and optional evidence recording. It is not a financial-verification step for SEO. Its 200-row cap needs pagination when inventory grows.

## Area-value audit (read-only)

The registry joins an exact area label without silently moving listings. Case-insensitive `ALUU` already matches Aluu. Counts below are active advertised listings, not currently qualifying SEO inventory.

| University | Recorded area | Rows | Proposed handling |
| --- | --- | ---: | --- |
| UNIPORT | Aluu | 26 | Matches Aluu. |
| UNIPORT | ALUU | 2 | Case-insensitive match to Aluu; optionally normalize casing during an authorized listing edit. |
| UNIPORT | Choba | 17 | Matches Choba. |
| UNIPORT | Alakahia | 15 | Matches Alakahia. |
| UNIPORT | Back of chem | 2 | Investigate exact locality; do not map to Choba or Aluu from the label alone. |
| UNIPORT | Ozuoba | 2 | Distinct area; research before proposing a page. |
| UNIPORT | Rumuosi | 2 | Distinct area; research before proposing a page. |
| UNIPORT | Delta Park | 1 | Verify whether this is a campus landmark or residential neighbourhood. |
| UNIPORT | Elelenwo | 1 | Verify the campus association and location. |
| RSU | Ada-George | 1 | Research locality and confirm campus association before a registry entry. |
| RSU | Elelenwo | 1 | Research campus association; no automatic mapping. |

Sixty UNIPORT rows match the three approved labels. Ten active rows remain outside approved neighbourhood mapping (eight UNIPORT and two RSU). No property area was updated.

All 70 active advertised rows had a listing WhatsApp number matching the existing Nigerian mobile pattern in the read-only check. This is a format check, not a claim that the number is reachable.

## Visual comparison

Baseline screenshots: `docs/evidence/national-seo-baseline-{375,768,1440}.jpg`. After screenshots: CI `browser-evidence` artifact (`test-results/national-seo-after-{375,768,1440}.jpg`). The baseline captures live inventory; the after view uses disposable fixture rooms. Compare layout and styling, not listing count or photos.

| Width | Observed difference |
| --- | --- |
| 375 px | The new green hero and amber eyebrow make the heading clearer; cards stay one column, with no horizontal overflow. The existing mobile navigation remains visible. |
| 768 px | Two-column cards remain; the larger hero and clearer search link add vertical space. |
| 1440 px | Three-column cards remain; header and footer retain HousePlug styling, with additional guide and safety sections. |

No production data, security policy or schema was modified for this review.

## Verification

The business-model correction passed 46 unit tests, TypeScript, lint (with existing image warnings), database tests and 14 disposable Postgres/PostgREST browser tests. The browser harness runs a production build with local test credentials. A standalone `npm run build` without Supabase environment values failed while prerendering `/login` and `/signup`; no production secrets were used. GitHub Actions must pass the final pushed commit before merge review.

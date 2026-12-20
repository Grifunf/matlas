# Bulk catalogue sourcing

Use the existing Node CLI for bounded, free Wikimedia intake. Start with a small smoke cohort, then aim for about 25 explicit QIDs spanning people, works and institutions in two underrepresented traditions. Size subsequent batches by how many claims reviewers can resolve.

| Route | Matlas use |
| --- | --- |
| Wikidata Action API, `wbgetentities` | Hydrate known IDs with labels, aliases, sitelinks and claims. Reuse the importer’s 25-item batches, revision tracking and retry behavior. [Wikidata data access](https://www.wikidata.org/wiki/Wikidata:Data_access) |
| Wikipedia Action API, `prop=revisions` | Resolve article revision IDs for the sitelinks and save permanent URLs. Use articles to locate primary and scholarly evidence. [MediaWiki revisions](https://www.mediawiki.org/wiki/API:Revisions) |
| Wikidata Query Service | Discover small thematic cohorts with bounded, selective queries when IDs are unknown. Save the query and its returned IDs so retrieval can be replayed. [Wikidata data access](https://www.wikidata.org/wiki/Wikidata:Data_access) |
| Wikidata JSON dumps | Revisit when a measured backfill outgrows requests against the public services. Stream and filter outside the repository. [Wikidata database downloads](https://www.wikidata.org/wiki/Wikidata:Database_download) |

Use a descriptive User-Agent with the maintainer’s project contact. Follow continuation tokens, honor rate limits and retry directions, and cache complete responses for each review batch. Keep raw batches in ignored artifacts. Wikimedia access policies apply to anonymous reads. Wikidata structured data is CC0. If later work reuses Wikipedia text or Commons media, check its own attribution and license requirements. The pilot uses original catalogue summaries and links to evidence. [Wikimedia access policy](https://www.mediawiki.org/wiki/Wikimedia_APIs/Access_policy) · [Rate limits](https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits) · [Wikidata licensing](https://www.wikidata.org/wiki/Wikidata:Licensing)

The staging CLI shows QIDs, pinned article revisions, claim IDs, ranks, qualifiers and raw references alongside possible catalogue matches. Match signals are confirmed external IDs and normalized names or aliases. Save decisions at claim level and check unresolved relationship targets during CAT-07. The smoke fixture checks replay without a catalogue rewrite. Integrate accepted results through the catalogue builders and check search, timeline, places and profiles. The CLI handles network access while the production browser remains offline-capable.

For mathematician coverage, the CLI can discover direct article members through Wikipedia categories. It records both page and item identity and retains unlinked articles for manual resolution. Category memberships and occupation claims select candidates. Inclusion in the catalogue requires a sourced mathematical contribution and a defensible dated assertion. [MediaWiki categorymembers](https://www.mediawiki.org/wiki/API:Categorymembers) · [First category cohort](mathematician-cohort-01.md)

The [resumed cohort](mathematician-cohort-02.md) records exact-ID coverage for all three exhausted categories and follows the original claims through review. The next coverage inventory will compare categories, curated lists and structured Wikidata occupation data.

## Connections

Start with high-specificity edges. For example, Wikidata’s author property can propose a work-to-person `written by` edge. Verify authorship against the exact edition or archive record and resolve both endpoints to stable Matlas IDs. Employment can propose `worked at` when the source and qualifiers support the role. A person-to-person student claim cannot be mapped to the institution-oriented `studied at` predicate without a suitable target and evidence. Save the source claim, direction, applicable interval, and disposition before integration. [Author property](https://www.wikidata.org/wiki/Property:P50) · [Employer property](https://www.wikidata.org/wiki/Property:P108) · [Student of property](https://www.wikidata.org/wiki/Property:P1066)

Treat article links, shared institutions and co-mentions as leads. Require a source that supports the exact direction and strength of an influence or collaboration claim. Keep unresolved targets and conflicting claims in staging. Begin with a small connected set of existing records and verify both directions in profiles and date-filtered related places before adding denser graph views.

## Live pilot

The first live run staged five items with both Wikidata and Wikipedia revisions. Two controls exercised matching before integration, and two new records passed claim review. Matlas lists both new records under **No mapped location**. The staged file is `.artifacts/wikidata-candidates.json`, with the pre-integration snapshot in `.artifacts/wikimedia-pilot-before.json`.

| Candidate | Wikidata revision | Wikipedia revision | Review decision |
| --- | --- | --- | --- |
| Qin Jiushao, Q565225 | 2557839694 | [1349679114](https://en.wikipedia.org/wiki/Special:PermanentLink/1349679114) | Matches the existing author. Keep the existing approximate lifespan and avoid inferring activity from birthplace or choosing between upstream birth years |
| Mathematical Treatise in Nine Sections, Q997981 | 2515890787 | [1375650355](https://en.wikipedia.org/wiki/Special:PermanentLink/1375650355) | Accept the 1247 work and authorship. Exclude the upstream suggestion that it is an edition or translation of the earlier Nine Chapters. Keep publication place unspecified. [MacTutor](https://mathshistory.st-andrews.ac.uk/Biographies/Qin_Jiushao/) |
| Takakazu Seki, Q470531 | 2582142412 | [1388679959](https://en.wikipedia.org/wiki/Special:PermanentLink/1388679959) | Leave staged for a separate review of dates and activity geography. [National Diet Library](https://www.ndl.go.jp/math/e/s1/2.html) |
| Takebe Katahiro, Q662447 | 2567394545 | [1357325914](https://en.wikipedia.org/wiki/Special:PermanentLink/1357325914) | Accept the 1664–1739 lifespan and summary of his mathematical work. Leave the activity marker and a student relationship for later review. [MacTutor](https://mathshistory.st-andrews.ac.uk/Biographies/Takebe/) · [National Diet Library](https://www.ndl.go.jp/math/e/s1/2.html) |
| Prasanta Chandra Mahalanobis, Q561478 | 2572534558 | [1391682258](https://en.wikipedia.org/wiki/Special:PermanentLink/1391682258) | Exact external-ID control. Preserve the reviewed Kolkata record |

After integration, a second live import found the two additions by exact Wikidata ID. `npm test` passed, including repeated deterministic fixtures, redirect and continuation coverage, 25-item request boundaries, and missing-revision handling. The browser opened both accepted records from search, the timeline and the place fallback and checked their source links. The catalogue validates 136 records, 56 places and 47 relationships.

## Importance

Pilot three presentation tiers: standard, notable within a tradition, and landmark. A reviewer records a short rationale and sources for each elevation based on documented influence, enduring use, or a substantive advance within its tradition. Review a mixed sample by era, region and record type. Pageviews and link counts may help find candidates, but reflect coverage and popularity. Keep these out of the tier calculation. Store the editorial tier separately from certainty, record selection and the featured presentation list. Start with equivalent search access across tiers and test bounded map sizes, clustering and a non-size cue before rollout.

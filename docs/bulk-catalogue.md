# Bulk catalogue sourcing

Use the existing Node CLI for a bounded, free Wikimedia pilot. Start with about 25 explicit QIDs spanning people, works and institutions in two underrepresented traditions. Keep the candidate count small enough to review, then size subsequent batches by how many claims reviewers can resolve.

| Route | Matlas use |
| --- | --- |
| Wikidata Action API, `wbgetentities` | Hydrate known IDs with labels, aliases, sitelinks and claims. Reuse the importer’s 25-item batches, revision tracking and retry behavior. [Wikidata data access](https://www.wikidata.org/wiki/Wikidata:Data_access) |
| Wikipedia Action API, `prop=revisions` | Resolve article revision IDs for the sitelinks and save permanent URLs. Use articles to locate primary and scholarly evidence. [MediaWiki revisions](https://www.mediawiki.org/wiki/API:Revisions) |
| Wikidata Query Service | Discover small thematic cohorts with bounded, selective queries when IDs are unknown. Save the query and its returned IDs so retrieval can be replayed. [Wikidata data access](https://www.wikidata.org/wiki/Wikidata:Data_access) |
| Wikidata JSON dumps | Revisit when a measured backfill outgrows requests against the public services. Stream and filter outside the repository. [Wikidata database downloads](https://www.wikidata.org/wiki/Wikidata:Database_download) |

Use a descriptive User-Agent with the maintainer’s project contact. Follow continuation tokens, honor rate limits and retry directions, and cache complete responses for each review batch. Keep raw batches in ignored artifacts. Wikimedia access policies apply to anonymous reads. Wikidata structured data is CC0. If later work reuses Wikipedia text or Commons media, check its own attribution and license requirements. The pilot uses original catalogue summaries and links to evidence. [Wikimedia access policy](https://www.mediawiki.org/wiki/Wikimedia_APIs/Access_policy) · [Rate limits](https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits) · [Wikidata licensing](https://www.wikidata.org/wiki/Wikidata:Licensing)

First extend staged output to show the QID, revision, article revision, claim IDs, ranks, qualifiers and evidence URLs alongside existing catalogue values. Flag duplicate QIDs, redirects, similar aliases and unresolved targets for review. Record decisions at claim level. Test replay from a saved fixture and verify a second import leaves the curated source files byte-for-byte unchanged. Run live after a project contact is configured. Integrate the accepted batch through the existing catalogue builders and check search, timeline, places and profiles. Keep network fetches in the CLI and the production browser offline-capable.

## Connections

Start with high-specificity edges. For example, Wikidata’s author property can propose a work-to-person `written by` edge. Verify authorship against the exact edition or archive record and resolve both endpoints to stable Matlas IDs. Employment can propose `worked at` when the source and qualifiers support the role. A person-to-person student claim cannot be mapped to the institution-oriented `studied at` predicate without a suitable target and evidence. Save the source claim, direction, applicable interval, and disposition before integration. [Author property](https://www.wikidata.org/wiki/Property:P50) · [Employer property](https://www.wikidata.org/wiki/Property:P108) · [Student of property](https://www.wikidata.org/wiki/Property:P1066)

Treat article links, shared institutions and co-mentions as leads. Require a source that supports the exact direction and strength of an influence or collaboration claim. Keep unresolved targets and conflicting claims in staging. Begin with a small connected set of existing records and verify both directions in profiles and date-filtered related places before adding denser graph views.

## Importance

Pilot three presentation tiers: standard, notable within a tradition, and landmark. A reviewer records a short rationale and sources for each elevation based on documented influence, enduring use, or a substantive advance within its tradition. Review a mixed sample by era, region and record type. Pageviews and link counts may help find candidates, but reflect coverage and popularity. Keep these out of the tier calculation. Store the editorial tier separately from certainty, record selection and the featured presentation list. Start with equivalent search access across tiers and test bounded map sizes, clustering and a non-size cue before rollout.

# CAT-03 · Statistics in Kolkata

Staged for editorial review against catalogue baseline `5d05464`. The proposals below are review notes outside the application bundle. No media or external identifiers are proposed for shipping in this batch.

| Candidate | Proposed ID | Wikipedia revision | Wikidata |
| --- | --- | --- | --- |
| Prasanta Chandra Mahalanobis | `mahalanobis` | [1367463744](https://en.wikipedia.org/w/index.php?title=Prasanta_Chandra_Mahalanobis&oldid=1367463744) | [Q561478](https://www.wikidata.org/wiki/Q561478) |
| Sankhyā: The Indian Journal of Statistics, inaugural publication | `sankhya-inaugural-publication` | [1308099846](https://en.wikipedia.org/w/index.php?title=Sankhya_(journal)&oldid=1308099846) | [Q7418720](https://www.wikidata.org/wiki/Q7418720), article's journal-level identifier |
| Indian Statistical Institute, foundation | `indian-statistical-institute` | [1363773186](https://en.wikipedia.org/w/index.php?title=Indian_Statistical_Institute&oldid=1363773186) | [Q3105568](https://www.wikidata.org/wiki/Q3105568) |

The person and institute articles have matching Wikidata items. Wikipedia's journal item link identifies Q7418720. The archive divides the journal into title and series runs, so the QID identifies the broader subject and should not be treated as an identifier for the inaugural issue. A case-insensitive search of `src/` for the names, Mahalanobis, Sankhyā/Sankhya, the QIDs and Kolkata/Calcutta found no matches. Check branch labels and choose a sourced representative Kolkata city coordinate during integration.

The revision links above come from the permanent-link metadata on each retrieved live article. The research browser could read the articles but could not reopen their `oldid` URLs directly. The journal's Wikidata ID comes from its Wikipedia sidebar link, which the research browser could not open on Wikidata.

## Person

Propose the lifespan 1893–1972 and Kolkata as a city-level place of statistical activity. The memoir cited by the article gives both lifespan dates and documents Mahalanobis's research and direction of the institute. ISI's founder profile independently confirms the Kolkata association and work on survey methods. Propose the search alias “P. C. Mahalanobis.” Use city precision for the work marker. Omit a continuous career interval until its endpoints are supported and avoid treating the birthplace as proof of activity. [C. R. Rao, INSA biographical memoir](https://insaindia.res.in/BM/BM5_7901.pdf) · [ISI founder profile](https://www.isical.ac.in/static/about/our_founder)

## Work

Propose the initial publication of the statistics journal in 1933, grouped as a work. JSTOR and the ISI library confirm the inaugural volume, while the KIT catalogue identifies June 1933. Contemporary reporting identifies Mahalanobis as editor and connects the journal with the institute. A biographical account credits Calcutta's Art Press with the original printing and publishing arrangements. Keep the 1933 publisher credit open, since the archive's publisher label covers the journal run. The article's publisher link was unavailable in the research browser. Use the supported year and a city-level Kolkata association if approved. Exclude an exact press location, later series history and publication-frequency claims. [JSTOR archive](https://www.jstor.org/journal/sankhya) · [ISI library holdings](https://library.isical.ac.in/cgi-bin/koha/opac-detail.pl?biblionumber=144173&viewallitems=1) · [KIT library catalogue](https://katalog.bibliothek.kit.edu/bib/1416708) · [Nature, 1933](https://www.nature.com/articles/132998a0) · [Biographical account of the journal's launch](https://cdlb.com.bd/wp-content/uploads/2022/05/Prasanta-Chandra-Mahalanobis.pdf#page=48)

## Institution

Propose 1931 for the foundation event in Kolkata. The institute's timeline identifies 17 December 1931 as the foundation of the learned society housed in the Statistical Laboratory. The 1933 report independently identifies December 1931. Registration in 1932, later relocation and the 1959 national designation are separate milestones. Exclude present-day campus coordinates, since the current campus is a different site from the foundation location. [ISI timeline](https://www.isical.ac.in/static/about/timeline) · [Nature, 1933](https://www.nature.com/articles/132998a0)

## Editorial decision

Codex reviewed this local batch on 20 December 2026 at the maintainer's direction.

- Approved Mahalanobis's lifespan and Kolkata work association from Rao's memoir, with survey work supported by the ISI founder profile. Leave his location interval unspecified.
- Approved the journal's 1933 inaugural publication, editorship and city-level association. Use the June 1933 catalogue evidence and contemporary reporting. Exclude a publisher credit and exact press location.
- Approved the institute's 1931 foundation in the Statistical Laboratory at Presidency College. Use a year-level timeline marker, with registration described separately.
- Approved a shared Kolkata city marker at `[88.36304, 22.56263]` and the existing Probability branch for these statistics records. The marker is representative of the city. Leave institution campus coordinates, the journal's later series, new relationships and media out of this batch. [GeoNames Kolkata](https://www.geonames.org/1275004/kolkata.html)

## Production verification

The approved person is in `src/catalog.ts`, the institution and work use the work builder via `src/works.ts`, and the city is in `src/places.json`. The built catalogue validates 132 records, 56 places, and 45 relationships.

The Edge production checks open all three records by search, apply a date in each record's range, activate each timeline entry by keyboard, and select each from the Kolkata group with WebGL disabled. The checks verify profile focus, current place selection, the historical source, and the GeoNames coordinate citation. The institution and journal use their 1931 and 1933 dates.

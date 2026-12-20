# Wikipedia list and Wikidata occupation coverage

The first list comparison pinned [List of Polish mathematicians, revision 1321954205](https://en.wikipedia.org/wiki/Special:PermanentLink/1321954205). The importer reads direct QIDs in its `Wdtable row/person3` rows and deduplicates them. The 132 rows in this revision give 132 unique identities. This method applies to lists that use the same template. Other lists need a selector for their actual biography rows.

The first occupation comparison preserved the first 50 results of a Wikidata Action API search for humans with an indexed mathematician occupation and Polish citizenship. This is a bounded discovery sample. The search order, current citizenship model and coverage of occupation labels shape who appears. Historical Poland, mathematical teaching and neighboring scientific fields may be documented differently across sources. The public SPARQL endpoint returned HTTP 429, so the pilot used the documented Wikidata Action API search for the bounded comparison. [Wikidata data access](https://www.wikidata.org/wiki/Wikidata:Data_access) · [Wikibase search syntax](https://www.mediawiki.org/wiki/Help:Extension:WikibaseCirrusSearch)

| Source | Inventoried | Exact catalogue identities | Overlap with the English Polish category | Overlap with the Polish-language category |
| --- | ---: | ---: | ---: | ---: |
| Original five categories | 108 | 104 | 17 | 75 |
| Pinned English list | 132 | 18 | 11 | 18 |
| Wikidata occupation search hits | 50 | 1 | 1 | 1 |
| Combined inventory | 255 | 104 | 17 | 75 |

The list and occupation search share 16 QIDs. Eighteen people from the list also appear in the original five categories. The combined inventory adds 147 distinct identities and establishes a 104/255 (40.8%) baseline. The original source set remains at 104/108 (96.3%). Exact matches count linked records. For example, the list’s Stefan Banach QID matches the shipped profile by name and remains an identity confirmation to review.

Forty-eight search hits had all three nondeprecated statements when checked against their Wikidata revisions. Two remain flagged for independent evidence review. Copernicus’s inspected revision has a deprecated citizenship claim for Poland. Grzegorz Bręborowicz’s inspected revision has a deprecated mathematician occupation. The remaining initially incomplete result, Samuel Dickstein, came from an older local manifest with no citizenship metadata, and a fresh read confirmed its normal-ranked citizenship statement. The raw discovery percentages retain all 50 search hits so the sampled result can be reproduced. [Copernicus revision](https://www.wikidata.org/wiki/Special:PermanentLink/2584877095) · [Bręborowicz revision](https://www.wikidata.org/wiki/Special:PermanentLink/2568238080) · [Dickstein revision](https://www.wikidata.org/wiki/Special:PermanentLink/2558718244)

## Replay and review

```powershell
npm run import:wikidata -- --resume .artifacts/wikimedia-coverage-108-reviewed.json --list 'List of Polish mathematicians' --list-revision 1321954205 --occupation Q170790 --citizenship Q36 --limit 50
npm run import:wikidata -- --resume .artifacts/wikimedia-list-occupation-before-review.json
```

The first command requires the configured Wikimedia contact and creates a fresh occupation sample. The second runs offline from the saved list and search rows, rechecking exact matches against the current catalogue. All search hits and their item revisions stay in the ignored manifest. `.artifacts/wikimedia-list-occupation-pending.json` lists the next candidates from the two new sources. `.artifacts/wikidata-occupation-audit.json` contains the three claim-rank spot checks. The production test passed on Edge, Firefox and WebKit. Fixtures exercise pinned list requests, malformed rows, invalid revisions, duplicate QIDs, bounded occupation search and union coverage. The offline replay preserved the five category inventories and all newly captured source rows.

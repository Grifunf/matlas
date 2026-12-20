# First Wikipedia category cohort

The intake on the workspace based on `60f2f1b` found 27 distinct Wikidata items and pinned all 27 English Wikipedia articles. The first Japanese and Indian women categories were exhausted for direct article members. The 19th-century Indian category had further results. Seki was also supplied as an explicit QID and appears once in the output.

| English Wikipedia seed | Direct articles captured | Outcome |
| --- | ---: | --- |
| [18th-century Japanese mathematicians](https://en.wikipedia.org/wiki/Category:18th-century_Japanese_mathematicians) | 11 | 3 accepted, 1 reconciled with an existing record, 7 deferred |
| [Indian women mathematicians](https://en.wikipedia.org/wiki/Category:Indian_women_mathematicians) | 4 | 2 accepted, 2 deferred |
| [19th-century Indian mathematicians](https://en.wikipedia.org/wiki/Category:19th-century_Indian_mathematicians) | 12 | 2 accepted, 10 deferred. Continuation retained |

The pre-review manifest is `.artifacts/wikimedia-cat09-before.json`. It retains the page IDs, category membership, continuation and pinned revisions for all 27 items. The current manifest at `.artifacts/wikidata-candidates.json` includes the catalogue matches after review.

## Accepted claims

| Record | Wikidata item and pinned article | Dates, work and geography | Evidence |
| --- | --- | --- | --- |
| Seki Takakazu | Q470531 · [1388679959](https://en.wikipedia.org/wiki/Special:PermanentLink/1388679959) | Use circa 1642–1708. The birth year is uncertain and the death year is documented. Describe his published solutions and algebraic work. Leave birthplace, priority claims and map location unassigned | [National Diet Library](https://www.ndl.go.jp/math/e/s1/2.html) · [MacTutor](https://mathshistory.st-andrews.ac.uk/Biographies/Seki/) |
| Ajima Naonobu | Q412791 · [1359245938](https://en.wikipedia.org/wiki/Special:PermanentLink/1359245938) | Use 1732–1798 and describe area and volume methods and manuscript circulation. Leave location unassigned pending a separately dated account of mathematical activity | [MacTutor](https://mathshistory.st-andrews.ac.uk/Biographies/Ajima/) |
| Aida Yasuaki | Q403863 · [1371961963](https://en.wikipedia.org/wiki/Special:PermanentLink/1371961963) | Use 1747–1817 and work on geometry and continued fractions. Mark Edo in 1769, the year of his move to the city where he worked on irrigation and river control | [MacTutor](https://mathshistory.st-andrews.ac.uk/Biographies/Aida/) · [GeoNames Tokyo](https://www.geonames.org/1850147/tokyo.html) |
| Ashutosh Mukherjee | Q4806139 · [1391800704](https://en.wikipedia.org/wiki/Special:PermanentLink/1391800704) | Use 1864–1924, conic geometry and the Calcutta Mathematical Society. Mark his 1887 honorary mathematics appointment at city precision | [Asutosh Memorial Institute](https://asutoshmemorial.org/timeline/) · [Nature article](https://www.nature.com/articles/038173a0) |
| Ganesh Prasad | Q5520849 · [1382355702](https://en.wikipedia.org/wiki/Special:PermanentLink/1382355702) | Use 1876–1935 and his work on potential theory, Fourier series and real functions. Mark the documented 1923–1935 Hardinge professorship in Calcutta | [Indian Mathematical Society](https://indianmathsoc.org/pdf/Ganesh-Prasad.pdf) |
| Mythily Ramaswamy | Q57584454 · [1376676715](https://en.wikipedia.org/wiki/Special:PermanentLink/1376676715) | Use the 2018 ICTS research talk as a dated activity in Bengaluru. Describe research in differential equations and control | [Research profile](https://www.icts.res.in/people/mythily-r) · [Talk abstract](https://www.icts.res.in/program/integrability2018/title-and-abstract) · [Venue](https://www.icts.res.in/program/integrability2018) · [GeoNames Bengaluru](https://www.geonames.org/1277333/bengaluru.html) |
| Vrushali Bokil | Q102259931 · [1370233046](https://en.wikipedia.org/wiki/Special:PermanentLink/1370233046) | Use her 2006 Oregon State appointment as a dated activity in Corvallis. Describe numerical wave propagation and mathematical ecology | [Faculty biography](https://science.oregonstate.edu/directory/vrushali-a-bokil) · [Department location](https://math.oregonstate.edu/) · [GeoNames Corvallis](https://www.geonames.org/5720727/corvallis.html) |

Reuse the existing Kolkata city citation. The two living researchers have activity dates and no lifespan assertions. Their profile subtitles explain the selected career milestones.

## Remaining review queue

- **Existing record** · Takebe Katahiro (Q662447) matched by Wikidata ID. Preserve the existing profile and its accepted claims.
- **Japanese cohort** · Honda Toshiaki, Arima Yoriyuki, Sakabe Kōhan, Kurushima Kinai, Fujita Sadasuke, Takahashi Yoshitoki and Yamaji Nushizumi need independent checks on dates and mathematical contributions. Compare the original dates and variant readings in library records before assigning places.
- **Indian women cohort** · Sonajharia Minz and Aloka Chakravarty need a review of their mathematical contributions and discipline scope before ingestion.
- **19th-century Indian cohort** · Ziauddin Ahmad, Raghunath Dhondo Karve, Bapudeva Sastri, R. P. Paranjpe, V. Ramaswamy Aiyer, R. Ramachandra Rao, Sudhakara Dvivedi, Syamadas Mukhopadhyaya, M. T. Naraniengar and Hoon Balakram need claim review. In particular, check occupation versus contribution for figures whose biographies focus on administration or other disciplines.

Nineteen profiles remain staged. The first review increment accepted seven profiles and identified one existing profile. Use these disposition counts to size the next review batch.

## Verification

The second live import pinned all 27 articles again and matched all seven additions by exact Wikidata ID. `npm test` passed the production suite, including search, keyboard timeline activation, dated place or no-location browsing, and historical source links for each new profile. Category fixtures cover continuation and articles without a Wikidata item. The build contains 143 records, 59 places and 47 relationships.

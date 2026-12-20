# Resumed Wikipedia category cohort

The CAT-09 inventory contained 27 items and a saved continuation for the 19th-century Indian category. Resuming the cursor added Sankara Varman and Prabodh Chandra Sengupta. The other categories were already exhausted. The resulting denominator is the 29 distinct direct article identities across the three English Wikipedia categories. It includes all candidates from this snapshot, including deferred ones.

| Category | Direct biographies inventoried | Exact catalogue matches before review | Exact matches after review | Coverage |
| --- | ---: | ---: | ---: | ---: |
| 18th-century Japanese mathematicians | 11 | 4 | 11 | 100% |
| Indian women mathematicians | 4 | 2 | 3 | 75% |
| 19th-century Indian mathematicians | 14 | 2 | 11 | 78.6% |
| **Combined** | **29** | **8** | **25** | **86.2%** |

Coverage rose from 27.6% to 86.2% on the same denominator. The resume operation preserved 27 existing article pins and fetched two new ones. `.artifacts/wikimedia-cat12-before-review.json` contains all 29 pinned candidates and the baseline count. The current report can be regenerated against the local catalogue without network access using the saved exhausted inventory:

```powershell
npm run import:wikidata -- --resume .artifacts/wikimedia-cat12-before-review.json
```

The percentages apply to this inventory. A Wikipedia-wide denominator requires a wider inventory across categories, lists and language editions. CAT-11 tracks that work.

## Seventeen accepted profiles

| Record | Wikidata item and pinned article | Reviewed scope | Evidence |
| --- | --- | --- | --- |
| Honda Toshiaki | Q3139962 · [1324097184](https://en.wikipedia.org/wiki/Special:PermanentLink/1324097184) | Edo mathematics education and writings on trade. Historical references disagree on 1743 or 1744 for his birth | [Historical dictionary](https://www.persee.fr/doc/dhjap_0000-0000_1982_dic_8_1_894_t1_0056_0000_3) · [Kotobank](https://kotobank.jp/word/本多利明-135132) |
| Arima Yoriyuki | Q3135437 · [1350593751](https://en.wikipedia.org/wiki/Special:PermanentLink/1350593751) | 1714–1783, wasan and the 1767 problem collection | [Kurume College](https://www.kurume-nct.ac.jp/LIB/pdf/kiyou/kiyou33.pdf#page=11) |
| Sakabe Kōhan | Q7402732 · [1294149730](https://en.wikipedia.org/wiki/Special:PermanentLink/1294149730) | 1759–1824, spherical trigonometry and navigation | [Journal of History of Science, Japan](https://www.jstage.jst.go.jp/article/jhsj/34/193/34_10/_article/-char/en) |
| Kurushima Kinai | Q3915605 · [1223446202](https://en.wikipedia.org/wiki/Special:PermanentLink/1223446202) | Death in 1757 and a problem counting relatively prime integers. Birth date is unknown | [Chiba University mathematics](https://www.math.s.chiba-u.ac.jp/~kitazume/kinai.html) |
| Fujita Sadasuke | Q5507492 · [1360649184](https://en.wikipedia.org/wiki/Special:PermanentLink/1360649184) | 1734–1807 and the 1789 collection of sangaku problems | [National Diet Library](https://www.ndl.go.jp/math/e/s1/c5.html) |
| Takahashi Yoshitoki | Q11671571 · [1341255832](https://en.wikipedia.org/wiki/Special:PermanentLink/1341255832) | 1764–1804 and joint development of the Kansei calendar with Shigetomi Hazama | [Historical dictionary](https://www.persee.fr/doc/dhjap_0000-0000_1993_dic_19_1_947_t1_0030_0000_2) · [National Astronomical Observatory of Japan](https://www.nao.ac.jp/en/gallery/weekly/2014/20140528-observatory.html) |
| Yamaji Nushizumi | Q11470954 · [1341258382](https://en.wikipedia.org/wiki/Special:PermanentLink/1341258382) | Repeating decimals and the Seki school. References give 1772 or 1773 for his death | [Kotobank](https://kotobank.jp/word/山路主住-144116) · [MacTutor](https://mathshistory.st-andrews.ac.uk/Biographies/Ajima/) |
| Aloka Chakravarty | Q107488106 · [1390786365](https://en.wikipedia.org/wiki/Special:PermanentLink/1390786365) | Biostatistics and the documented 2020 professional presentation. Use an activity date | [American Statistical Association](https://ww2.amstat.org/meetings/biop/2020/onlineprogram/ViewPresentation.cfm?file=301209.pdf) · [FDA](https://www.fda.gov/media/163680/download#page=19) |
| Bapudeva Sastri | Q4857748 · [1350220723](https://en.wikipedia.org/wiki/Special:PermanentLink/1350220723) | Use the 1861 edition of the translation as a milestone. Describe mathematical teaching and textbooks separately | [Royal Museums Greenwich](https://www.rmg.co.uk/collections/library/rmgl-119745) · [Pustakālaya](https://pustakalaya-org.github.io/vol11_ganita/chapter13_beyond_sanskrit.html) |
| Ziauddin Ahmad | Q8071382 · [1390657380](https://en.wikipedia.org/wiki/Special:PermanentLink/1390657380) | Mathematics teaching and documented 1901 doctorate at Allahabad. Omit conflicting birth and Göttingen doctorate dates | [Ziauddin University](https://zu.edu.pk/sir-dr-ziauddin-ahmad/) · [Pakistan Mathematical Society](https://www.pakms.org.pk/newsletter/Newsletter%2021.pdf#page=4) |
| R. P. Paranjpye | Q7273900 · [1383135428](https://en.wikipedia.org/wiki/Special:PermanentLink/1383135428) | 1876–1966 and the 1902 Fergusson College appointment in Pune | [Indian Mathematical Society](https://indianmathsoc.org/pdf/Paranjapye.pdf) · [GeoNames Pune](https://www.geonames.org/1259229/pune.html) |
| V. Ramaswamy Aiyer | Q7906208 · [1322049936](https://en.wikipedia.org/wiki/Special:PermanentLink/1322049936) | 1871–1936, 1894 Central College appointment and the mathematical society he organized | [Founding address on MacTutor](https://mathshistory.st-andrews.ac.uk/Extras/Founding_Indian_Math_Soc/) |
| M. T. Naraniengar | Q15997002 · [1388144238](https://en.wikipedia.org/wiki/Special:PermanentLink/1388144238) | 1907 mathematical society founding and Central College teaching in Bengaluru | [Founding address on MacTutor](https://mathshistory.st-andrews.ac.uk/Extras/Founding_Indian_Math_Soc/) |
| Sudhakara Dvivedi | Q7633752 · [1350220859](https://en.wikipedia.org/wiki/Special:PermanentLink/1350220859) | Editorial work on Sanskrit mathematical texts and the 1892 publication of Gaṇakataraṅgiṇī | [Indian Journal of History of Science](https://insa.nic.in/writereaddata/UpLoadedFiles/IJHS/Vol54_3_2019__Art01.pdf) |
| Syamadas Mukhopadhyaya | Q7659452 · [1382427552](https://en.wikipedia.org/wiki/Special:PermanentLink/1382427552) | 1909 proof of the four-vertex theorem for strictly convex curves, with broader generalizations kept outside the claim | [DeTurck et al.](https://arxiv.org/abs/math/0609268) |
| Sankara Varman | Q7418643 · [1341567937](https://en.wikipedia.org/wiki/Special:PermanentLink/1341567937) | 1819 composition of the Sadratnamala and its work on circle approximation. Use the dated work in place of disputed lifespan estimates | [M. D. Srinivas](https://iks.iitgn.ac.in/wp-content/uploads/2016/02/Kerala-School-of-Astronomy-and-Mathematics-MD-Srinivas-2012.pdf) |
| Prabodh Chandra Sengupta | Q7237274 · [1372257758](https://en.wikipedia.org/wiki/Special:PermanentLink/1372257758) | Historical mathematical astronomy and the 1947 publication of Ancient Indian Chronology | [University of North Bengal](https://ir.nbu.ac.in/items/c157c551-9f5e-4691-b86b-bb22f32e56ac) |

## Four pending dispositions

- **Sonajharia Minz, Q95951603** · The university profile describes computer science and applied computing. Review for the second-discipline pilot or a distinct, documented mathematical contribution. [Jawaharlal Nehru University](https://www.jnu.ac.in/content/sonaminz)
- **Raghunath Dhondo Karve, Q7283013** · Available biographical evidence centers on social reform. Identify the dated mathematical teaching or work that the profile would represent. [Jane Addams Digital Edition](https://digital.janeaddams.ramapo.edu/items/show/30491)
- **R. Ramachandra Rao, Q7273950** · The founding account lists him as a member and civil servant, and the Ramanujan biography documents patronage. A catalogue profile needs a specific mathematical contribution or a future role for mathematical patrons. [Founding address](https://mathshistory.st-andrews.ac.uk/Extras/Founding_Indian_Math_Soc/) · [Ramanujan biography](https://mathshistory.st-andrews.ac.uk/Biographies/Ramanujan/)
- **Hoon Balakram, Q15989820** · The pinned article is a discovery lead. Independent evidence for the dates and contribution is still pending.

## Verification

The local catalogue contains 113 people among 160 records, with 26 people linked to verified Wikidata IDs. `npm test -- --cross-browser` passed on Edge, Firefox and WebKit. It validates every new record and place, checks resume and cross-category deduplication with fixtures, and exercises representative additions through search, timeline selection, dated place browsing, and profile citations. The final log is `.artifacts/logs/mathematician-cohort-two-final.log`.

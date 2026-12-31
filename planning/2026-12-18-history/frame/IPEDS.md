# Which institutions enter the US history search?

The [NCES IPEDS files](https://nces.ed.gov/ipeds/datacenter/DataFiles.aspx?goToReportId=7) identify reporting units by UNITID. The 2024 directory and revised completions cover awards from July 2023 through June 2024. The 2025 directory and [provisional completions](https://nces.ed.gov/ipeds/survey-components/data-release-schedule) cover July 2024 through June 2025. The [source manifest](ipeds-sources.tsv) pins both directories, both completions releases and their four data dictionaries as retrieved on December 18, 2026. In C2024_A.zip, only c2024_a_rv.csv contributes records. Adding the unrevised member would double-count degrees.

| Scope | Directory units | Positive first major | Positive second only | Explicit zero only | No qualifying row | Any qualifying row |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 2024 | 6,072 | 1,161 | 6 | 79 | 4,826 | 1,246 |
| 2025 | 5,985 | 1,148 | 12 | 74 | 4,751 | 1,234 |
| Either year, distinct units | 6,167 | 1,200 | 6 | 46 | 4,915 | 1,252 |
| 50 states and DC, either year | 6,026 | 1,193 | 6 | 46 | 4,781 | 1,245 |

The full directory includes US territories and freely associated states. The seven additional units with a qualifying record are in Puerto Rico and Guam. One university system can report multiple campuses. Count each UNITID once in the union, even when campus websites coincide. Neither directory is a census of syllabus availability. A former public syllabus may outlive a program or a college.

## Selection

Join each directory to its same-year completions file. Require AWLEVEL 5 (bachelor’s), a six-digit [CIP 54 history code](https://nces.ed.gov/Ipeds/cipcode/cipdetail.aspx?cipid=90044&y=56) and a reported CTOTALT count. MAJORNUM 1 and 2 distinguish first and second majors. The source dictionaries label XCTOTALT R as reported. All qualifying rows have that flag. The importer rejects a different flag pending review.

The CIP codes are 54.0101 general history, 54.0102 American, 54.0103 European, 54.0104 history and philosophy of science and technology, 54.0105 public/applied, 54.0106 Asian, 54.0107 Canadian, 54.0108 military and 54.0199 other history. Of the 1,200 positive first-major units, 1,190 had general history in at least one year and 10 only specialized codes. Art history, teacher education and interdisciplinary programs coded outside 54 do not trigger inclusion.

The first applicable status wins across either year.

- `first` means at least one first-major bachelor’s completion.
- `second_only` means a positive second-major count with no positive first-major count.
- `zero` means at least one qualifying record, all with zero counts.
- `no_row` means no qualifying record in that directory year. Treat numeric zeros in these rows as placeholders. A UNITID missing entirely from one directory has no entry in that year's table.

MIT (166683) had one second major in 2024 and a zero row in 2025. Mississippi Valley State (176044) had no qualifying row in either year despite [older documented coursework](../../../planning/2026-11-28-history-majors/mvsu/README.md). A positive-first-only filter loses both. Tennessee State and Johnson C Smith had positive first-major completions in 2024 and no qualifying row in 2025. Such changes warrant a catalog check before making claims about closure.

## Reproduction

Use Node 22 or newer and Info-ZIP unzip. Run from the directory containing ipeds.mjs. CACHE is a private scratch location outside the repository and TABLES the location of the two annual TSVs. The explicit fetch step saves official public statistical archives before offline verification. A source replacement with the same filename fails the hash check. Keep the pinned release or review the new release and update its manifest deliberately.

```
node ipeds.mjs --fetch CACHE
node ipeds.mjs --check CACHE TABLES
node ipeds.mjs --write CACHE NEW_TABLES
node --test ipeds.test.mjs
```

Both annual tables retain every directory UNITID, INSTNM as institution, STABBR as state, WEBADDR as website, CITY and the raw SECTOR, CYACTIVE and ICLEVEL codes. Domain preserves subdomains other than a leading www. Where no site was supplied the field stays blank. First and second are separate totals. General and specialized subdivide first. The reported field lists CIP, major number and count in that order, separated by colons. A dash denotes no qualifying record. No inference about classroom reading or degree requirements comes from these statistical tables.

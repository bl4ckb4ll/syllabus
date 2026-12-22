# Results for all 894 outstanding History sections

The [December 18 listings](../../2026-12-18-history/portals/sections.tsv) contained 976 public sections. An initial sample covered 46. The [next review](../portals/README.md) added 35 and held one. We retrieved and examined the 894 others, including calendars and prose under headings such as “No textbook required”. Every section now has a [decision](decisions.tsv).

| Review | Sections with titles | Reading records | Explicit assignments or schedules |
| --- | ---: | ---: | ---: |
| Structured material lists | 477 | 866 | 674 |
| Additional lists and schedules | 344 | 1,785 | 1,349 |
| Total added | 821 | 2,651 | 2,023 |

Across 33 reporting units, 626 of the 821 sections have at least one explicit assignment or scheduled reading. The 73 holds include an excluded graduate seminar and courses with unspecified readings, individualized projects and subscriptions without a named work. A hold means we could not establish an eligible title in this review. The selected portions and works at each section can be incomplete.

## What counts

- [Source receipts](receipts.tsv) record the retrieved documents. The [course table](courses.tsv) keeps the campus, term, section, instructor where identifiable and source digest. [Instructor names](instructors.tsv) come from the public document. The [campus review](identity/README.md) separates eight Kent State and five Ohio State campuses. Six new Kent State campuses have no qualifying federal row and four Ohio State campuses have reported completions. Their readings cannot be assigned to the main campuses. [FIU dual enrollment](scope.tsv) is identified separately.
- [Reading entries](readings.tsv) retain individual locators, status and selected portions. There are 1,335 required, 661 scheduled, 27 explicitly assigned, 461 otherwise listed, 131 optional, 30 recommended and six alternatives in pairs. A syllabus requiring one of two texts does not establish that either individual title was compulsory. Three Georgia Gwinnett instructor notes explicitly recommend a book under a required heading. A Texas A&M–Corpus Christi manual carries contradictory labels and remains listed. Spring 2027 offerings remain outside the assignment count.
- The Corpus Christi HIST 1302 sections [011](https://tamucc.simplesyllabus.com/api2/doc-html/mbgnd2oro) and [012](https://tamucc.simplesyllabus.com/api2/doc-html/wiqg74cn2) schedule Elsa Barkley Brown’s *The Labor of Politics*. Their printed ranges differ, pp. 407–417 and 75–85. The [comparison](https://bl4ckb4ll.github.io/syllabus/#degree-path/compare/tamucc-mbgnd2oro~tamucc-wiqg74cn2) keeps each range tied to its own source.
- [Course placements](matches.tsv) distinguish prescribed courses, choices and general education. The [candidate placements](identity/matches.tsv) include courses with no published readings. Only sections with readings and a reviewed role appear in the comparison. A historical rule may describe a different cohort.
- The [edition review](editions/README.md) adds 714 specific Archive links, including 567 restricted and 147 with access unverified. It also adds 129 publisher links and 51 phone edition matches. A copy does not determine a reading’s status.

## National comparison after this pass

| Evidence | 50 states and DC with completions | Original History frame | All units in this study |
| --- | ---: | ---: | ---: |
| Reporting units | 1,199 | 1,252 | 1,259 |
| At least one documented major rule | 286 | 290 | 291 |
| Any reading record | 186 | 191 | 198 |
| Explicit assignments or schedules | 172 | 177 | 183 |
| Both a rule and an assignment | 112 | 114 | 115 |
| Assigned text in a course with a documented major role | 40 | 42 | 43 |

The [earlier investigation](../README.md) explains the two-year federal denominator. The [national index](../../../reading-room/web/data/history-index.tsv) and [expanded course matches](../../../reading-room/web/data/history-matches.tsv) give the underlying rows. Of 4,226 explicit assignments in the national comparison, 1,172 are linked to a major course. Of these, 162 are in 45 sections of prescribed courses at 23 units. The others include choices, conditional tracks and a dual-purpose survey. There are 1,061 units without reading records in the original frame, 118 with earlier discovery leads and 943 without.

## Reproduction

The [intake instructions](INTAKE.md) describe replay from the refreshed public index. Run the following from the repository root with Node 24.24.0 and a private CACHE directory outside Git. The item preview is for private review. Use lines or blocks in place of items to review unstructured readings.

```
node planning/2026-12-21-history/batch/extract.mjs "$CACHE" items
node planning/2026-12-21-history/batch/verify-locations.mjs "$CACHE"
node --test planning/2026-12-21-history/batch/*.test.mjs planning/2026-12-21-history/batch/editions/*.test.mjs
node reading-room/source/check-shelf.mjs
```

A replay verifies each digest and the existence of the cited item or line. It cannot decide whether the instructor required it. Follow the [campus](identity/README.md) and [edition](editions/README.md) instructions separately. Keep reading rows append-only because existing reading IDs use physical line numbers. The [History build](../../../reading-room/source/history/README.md) regenerates the directory and catalog. The [published artifact checks](../../../reading-room/source/pages/README.md) use the reviewed data hashes and the [expected counts](../../../reading-room/source/history/snapshot.json).

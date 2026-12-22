# What do History majors have to take and read?

**Update.** The [review of the remaining 894 sections](batch/README.md) supersedes the initial figures below. It adds 2,651 readings at 33 reporting units, including ten additional campuses.

Open **School coverage** in the [Reading Room](../../reading-room/README.md). Select **Positive · states + DC** for the national comparison. **Rule and assignments** finds reporting units with both kinds of evidence. **Major-linked assignments** additionally requires a reviewed connection between a particular course and a major. A section can be older than the catalog.

## National counts on December 21, 2026

| Evidence per UNITID | Positive completions in states and DC | Original History frame | Including one earlier collection outside the frame |
| --- | ---: | ---: | ---: |
| Reporting units | 1,199 | 1,252 | 1,253 |
| At least one History major rule | 286 | 290 | 291 |
| Any course reading record | 182 | 187 | 188 |
| Explicit assignment or schedule | 167 | 171 | 172 |
| Major rule and explicit assignment at the same unit | 112 | 113 | 114 |
| Explicit assignment in a course with a documented major role | 34 | 35 | 36 |

The [IPEDS reconstruction](../2026-12-18-history/frame/IPEDS.md) uses bachelor’s awards in CIP 54, including general and specialized History. The revised 2024 and provisional 2025 files cover July 2023 through June 2025. Count a UNITID once across years. The national comparison includes 1,193 units with first-major completions and six with second-major completions only. The original frame also includes 46 zero-award units and seven in Puerto Rico and Guam. Mississippi Valley State has older evidence outside that frame. Completions can lag program changes. History courses in general education or teacher preparation do not establish a History major.

The [national index](../../reading-room/web/data/history-index.tsv) is the join by UNITID. Filter `frame` to `positive_us` for the first column. Count `major` values direct, indexed or retained, then test `assigned` and `assigned_in_matched_courses` independently for positive values. The [full directory](../../reading-room/web/data/history-coverage.tsv) keeps the original discovery signals for 6,167 units. A host shared by multiple campuses can produce several leads for one page.

## Degree requirements

Following the [Philosophy collection](https://github.com/bl4ckb4ll/blackball/tree/695cd515e83f237dc448da1639da0d8319a0706e/education/philosophy/curricula), we checked university catalogs, department requirements and dated program documents. We started with the unresolved leads and existing reading collections. Similar catalog paths at schools in the Philosophy collection helped locate additional History pages. A URL or a degree title alone cannot qualify.

The [reviewed outlines](requirements/majors.tsv) preserve the program name, stated units, mandatory courses, permitted choices, limitations, year where available, source and locator. The [browser projection](../../reading-room/web/data/history-majors.tsv) retains those fields. One substantive rule is enough for inclusion. Blank years and totals remain unknown. Individual rules can cover one track or part of a degree. No inference about a student’s eligibility, graduation or required books follows from a major rule alone.

| Source of a counted rule | Positive completions in states and DC | Entire collection |
| --- | ---: | ---: |
| Reviewed source body with SHA-256 | 252 | 255 |
| Indexed excerpt of official material | 25 | 26 |
| Rule carried forward from earlier review | 9 | 10 |

Six additional sample plans are shown separately. Of the 138 previously unresolved units with leads, 126 have a rule, six have only a plan and [six remain unresolved](requirements/holds.tsv). Of the 85 with earlier extractable text, 80 have a rule. Across the national comparison 913 units still lack documented rules.

The [URL recheck](requirements/sources.tsv) records the result for each of 295 distinct addresses without fragments. It found History text at 267, flagged four for inspection and could not recover 24. The recheck is independent of the reviewed version. Dynamic pages and archives can have different digests. Preserve the earlier hash, date and locator on a refresh. A capture timestamp cannot supply the catalog year.

## When a reading counts

The [earlier collection](../2026-12-18-history/followup/README.md) held 2,945 rows at 167 institutions. Two passes added 284 rows from 64 course examples, including 218 explicit assignments or schedules. There are now 3,229 records in 682 course examples at 188 institutions. Of those records 2,322 meet the explicit test across the collection and 2,283 do so within the national comparison.

- [Document recovery](recovery/README.md) re-extracted all 169 distinct previously readable URLs. The pass added 119 rows at 20 schools, with 97 explicit rows at 18. Of the 138 units, 65 with earlier text and 53 without still lack reading records.
- [Simple Syllabus reconciliation](portals/README.md) accounted for all 930 remaining listings. We added 165 rows from 35 sections across 11 campuses, including Kent State at Stark. One further section provided only individual research lists. The 894 others await review. The original frame now has 1,065 units without any reading list, including 118 with discovery leads and 947 without.
- [Reading labels](requirements/labels.tsv) and [specific assigned portions](requirements/portions.tsv) distinguish explicit requirements or schedules from suggestions, unqualified listings, bookstore adoptions, cancelled proposals and future offerings. For example, a suggested textbook can still have an assigned chapter. The narrow count is a lower bound. Keep alternatives and optional titles in the full list with their original wording.
- [Course judgments](requirements/matches.tsv) give the rationale for 100 section placements. The [expanded table](../../reading-room/web/data/history-matches.tsv) includes the term, count and supporting URL. There are 43 required-course matches, 49 choices, three in another track, one documented dual use and four general-education cases excluded from the linked count. The 34 units in the national comparison have 302 explicit records in courses with a major role. A matching number across years does not establish credit for a particular cohort.
- [Book access](access/README.md) adds 133 Archive links for 132 readings and six phone edition matches. All 3,229 readings have Archive and AbeBooks searches. Of these records, 884 have specific Archive links and 114 have phone editions. Check access restrictions, translations and pages. AbeBooks links may earn a commission.

For example, the Texas Lutheran fall 2017 HIST 131 syllabus explicitly counts the course toward both general education and major hours. Colorado Denver’s HIST 1400 schedule assigns chapters, but its Humanities Core designation alone does not place the course in the major.

## Reproduction

From the Syllabus repository root with Node 24.24.0, check the existing tables and build an offline catalog in a new directory.

```
node reading-room/source/history/build.mjs
node --test reading-room/source/history/*.test.mjs planning/2026-12-18-history/*/*.test.mjs planning/2026-12-21-history/*/*.test.mjs
node reading-room/source/check-shelf.mjs
node reading-room/source/pages/build.mjs preview
node reading-room/source/pages/check.mjs preview
```

The [History build guide](../../reading-room/source/history/README.md) covers regeneration and the [Pages checks](../../reading-room/source/pages/README.md) cover browser behavior. Use the dated IPEDS release hashes above to rebuild the denominator. The [Flexible Pipes replay](https://github.com/isomorphisms/flexible-pipes/tree/d52a4f8a1e8ec16cbeb7d89209afd63fac784c09/scripts/history) fixes the earlier 138-unit queue, scans 134 ranges for 132 domains in CC-MAIN-2026-51 and retains 156 new URLs across 50 domains. It verifies 14 selected WARC captures and provides the catalog recheck command. Preserve the distinction between an index hit, a retrieved document and a reviewed claim. Source bodies and caches stay outside Git.

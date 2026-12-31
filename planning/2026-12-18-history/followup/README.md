# Following up on the national History search

The [first pass](https://github.com/bl4ckb4ll/syllabus/tree/a7f37da6f3cd8ecba39be82365e55c65e82c7c09/planning/2026-12-18-history) left 205 schools with URLs to inspect. We checked 613 distinct URLs, including those on shared domains, and looked beyond them through searches for instructor sites, public archives and departmental program reviews. This pass adds 644 reading records from 157 sections at 86 more institutions. The collection now covers 167 schools across 50 states, DC, Guam and Puerto Rico. That geographic reach does not establish completeness.

## What a student could read

- [Arkansas at Monticello](local/README.md) has 27 records across all 11 courses in one possible History major. Five numbers are specified. Six upper-division electives illustrate a choice of three American and three non-American courses. The syllabi span ten years.
- [Tennessee at Chattanooga](chattanooga/README.md) has 50 readings for ten courses in a 13-course example plus five readings for two alternatives. After fixing the five breadth choices with evidence, the sixth needs to be a 3000-level World course. That place and two electives are open.
- Compare [two Boston University history methods courses](newengland/courses.tsv), the [two Kentucky uses of Las Casas](interior/readings.tsv), or [the two Puerto Rico history syllabi](puerto/readings.tsv). Mayagüez assigns different portions of one textbook. The department places those courses in year two. A dated course list never establishes what every student read.
- [Alaska](alaska/confirmation.tsv) has two direct historical syllabi and corroboration that the classes ran. One additional Summer 2021 course in [Pacific](pacific/README.md) survives here through indexed text. Its original PDF returned 404. The stored digest identifies that reading line only.

## What was checked

| Status | Earlier lead group | Earlier group without leads |
| --- | ---: | ---: |
| Added reading evidence | 67 | 19 |
| Still missing readings | 138 | 948 |
| Starting number of schools | 205 | 967 |

For 149 of the 205 schools at least one earlier URL returned extractable text. For 56, none did. Among the 138 still without a reading, 85 had extractable text and 53 did not. These are host-level results. Some courses were found through completely different sources. No identity or teaching claim follows from a shared hostname.

[Queue](queue.tsv) has 626 campus–URL pairs. [Receipts](receipts.tsv) cover every distinct URL, including 428 with text and 185 other outcomes. Redirects remain separate. The first 60 pages of a PDF were sufficient for discovery in many cases. A candidate can be an unrelated course, department listing, proposal, or a syllabus with materials behind a login.

[Sources](sources.tsv) identifies the school collection, line in courses.tsv and SHA-256 digest for each of 157 sections. We checked the 156 direct-source digests against 134 distinct local documents. Multi-section reports account for much of the reuse. Catalog, text and instructor matches were reviewed separately. Original documents remain at their public sources. Raw caches, contact details and third-party page bodies stay out of this repository.

## Repeat the work

Use Node 22 or newer and Poppler. Run from this directory with a private scratch directory outside Git. The original reporting frame and ten-school plus 71-school mapping are kept intact so the queue can be reconstructed even after the shelf expands.

```
node queue.mjs > /tmp/history-queue.tsv
node queue.mjs urls > /tmp/history-urls.txt
node review.mjs /tmp/history-urls.txt /tmp/history-research research > /tmp/history-results.tsv
node review.mjs /tmp/history-urls.txt /tmp/history-research offline > /tmp/history-replay.tsv
node --test *.test.mjs
```

Use a fresh cache to measure current responses. Offline replay reproduces successfully saved bodies. A missing body cannot reconstruct a prior HTTP status. Four workers process hosts, one URL at a time per host. The limit is 12 MiB per response. No redirects or credentials. The program makes direct public research copies. It supplies no native ICU or checked Ithon acquisition claim.

The regional trails record the additional searches and source decisions in [Atlantic](atlantic/README.md), [Interior](interior/README.md), [New England](newengland/findings.tsv), [Pacific](pacific/trail.tsv), [Plains](plains/README.md), [Rice](prairie/README.md), [Guam and three states](local/searches.tsv), [Chattanooga](chattanooga/searches.tsv), [Mayagüez](puerto/findings.tsv) and [Alaska](alaska/trail.tsv). The separate [access review](access/review.tsv) records each ISBN and title-search outcome. None of the raw leads enters the shelf automatically.

Use the [build and book access instructions](../../../reading-room/source/history/README.md) from the repository root. Never reorder earlier reading lines without updating IDs and their pinned evidence links.

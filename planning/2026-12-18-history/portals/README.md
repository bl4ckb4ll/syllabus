# Public History syllabi on Simple Syllabus

The December 18, 2026 selection covers 26 US campuses with undergraduate History programs. The 28 public search pages yielded 4,212 records across terms and access levels. Of these, 976 were public section candidates matching the selected term, subject and course numbering. We selected 46 syllabi at 23 campuses and recorded 106 book or text references. Counts describe section appearances. Repeated titles at different schools count separately.

The comparison pairs early US surveys with topical courses, seminars and historical methods where available. Florida queries cover American history (AMH) only. Most campuses use fall 2026. Sam Houston State uses spring 2026 and North Texas uses a published spring 2027 plan. In the three queries without eligible results, North Carolina A&T listed campus-only syllabi, Akron listed private records and Texas Tech listed a spring 2027 graduate course. Other terms, history prefixes or departmental websites may yield more.

## Evidence

- `targets.tsv` identifies the school, IPEDS UNITID, public host label, term, course prefix and official program page. School names follow the national frame.
- `portal-index.tsv` records one row per public result page, including its URL and SHA-256 digest. Only the rows marked `sampled` in `sections.tsv` have reviewed book data here. The rest are leads. The public index can include special programs, dual enrollment or offerings at other campuses. Section numbers beginning with 1–4 are a discovery filter, with 3–5 digits plus any letter suffix. Texas A&M is filtered to College Station.
- `schools.tsv`, `courses.tsv` and `readings.tsv` link the reviewed sample. The course ID combines the campus host label and published document ID. The course code includes the section as printed. Placement describes the course type. Consult the degree page for requirements. A section's reading list cannot establish that all majors take the course.
- Each course digest covers the public HTML response body before parsing. The locator identifies a heading and item or block in the repository's [existing parser](../../../reading-room/source/history/discover-history-syllabi.mjs). Multiple readings can share one block. We checked titles against the syllabus and combined repeated formats in the same section. Author credits, editions and ISBNs can reflect publisher or bookstore shorthand. Blanks mean the field was unavailable or uncertain.

| Status | Count | Meaning |
| --- | ---: | --- |
| required | 66 | Identified as required by the syllabus |
| scheduled | 26 | Identifiable in the calendar, reading sequence or assessment |
| listed | 10 | Materials named without a clear requirement, including combined required and recommended lists |
| optional | 1 | Optional or recommended |
| planned | 3 | Future section published in advance |

## Reproduce the selection

From this directory, use Node.js 20 or later. The tests run offline.

```sh
node --test portals.test.mjs
node portals.mjs --save /tmp/history-public-cache --output /tmp/history-public-live
node portals.mjs --offline /tmp/history-public-cache --output /tmp/history-public-replay
```

Use an empty directory outside the repository for each new live cache. To inspect one portal, append `--school ggc` to both collection and replay. To limit the run to public search metadata, append `--index`. The script reads one page at a time and waits at least one second between request starts. It fetches document bodies only for reviewed IDs still advertised as public. It checks page lengths, totals and duplicate IDs and rejects redirects.

The script regenerates `portal-index.tsv` and `sections.tsv` in the output directory. Compare the new receipts to the saved snapshot. `review-check.tsv` reports current document hashes and locator counts. A removed section, changed body, changed metadata or missing locator causes a nonzero exit. A locator match confirms a block still exists. A person must read it to identify the assigned text and decide whether a new reading row belongs in the sample. Preserve earlier receipts when making a new selection.

The cache can include names and contact details that appear in public source documents. Keep the raw JSON and HTML out of the repository. The snapshot contains links, digests, course metadata and bibliographic notes.

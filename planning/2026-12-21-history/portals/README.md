# Which public History sections still need review?

On December 21, 2026 we checked the [original 976 sections](../../2026-12-18-history/portals/sections.tsv) against the Reading Room and refreshed [all 28 public index pages](portal-index.tsv) from the 26 campus queries. All 976 document IDs remained in the public results. The later Reading Room work had already used 46, exactly the original sample. None of the other 930 matched an existing course ID, source URL or campus, term and section code.

The [reconciliation](reconciliation.tsv) points back to physical lines of the original section table. The query target can differ from the campus where a section was offered. A blank campus determination (marked `-`) carries no claim about the instructor or degree. At Texas A&M–Corpus Christi, 22 sections of HIST 1301 changed only the capitalization and punctuation of the [listed title](index-changes.tsv). They remain in the unreviewed group.

| Disposition of the 930 | Sections |
| --- | ---: |
| Reviewed and entered | 35 |
| Reviewed with individual research lists only | 1 |
| Still awaiting review, including the 22 renamed listings | 894 |

We reviewed every unsampled section with an unchanged listing whose title matched the [methods and seminar filter](review.mjs). It includes research, historical writing, historiography, historian, methods, seminar and capstone titles. The [36 receipts](receipts.tsv) identify the public HTML responses. Toledo’s [honors research section](holds.tsv) supplies individual reading lists. The other 35 sections at 11 campuses yield [165 reading records](readings.tsv). Of those, 75 are explicitly required, 46 scheduled, 42 listed without an individual requirement and two optional. The sample includes selected readings, with no claim that a list is exhaustive.

## Campus identity

Kent State explains how a shared host can hide a campus. On page 15 of the registrar’s [Academic Scheduler Banner User Guide](https://www-s3-live.kent.edu/s3fs-root/s3fs-public/file/Academic_Scheduler_Banner_User_Guide.pdf?VersionId=wMFRjcn1bFTgqJ0UQZSOyduhQ.D3JVf_#page=15), revised September 2018, section numbers 001–199 belong to Kent and 600–699 to Stark. The [range table](kent-sections.tsv) supplies a hint for each of the 80 portal results. The code leaves unrecognized and overlapping ranges unresolved. Only 29 numbers point to Kent and 19 to Stark. The remaining 32 point to six other campuses.

For HIST 32050, [section 001](https://kent.simplesyllabus.com/api2/doc-html/dnhvy4uso) lists five readings at Kent. [Section 600](https://kent.simplesyllabus.com/api2/doc-html/pxh4cg2gd) lists four at Stark, UNITID 203465. The [Stark faculty directory](https://www.kent.edu/stark/history-faculty) also places instructor James Seelye there. Both sections have a combined required or recommended heading. The [2026–27 catalog](https://catalog.kent.edu/colleges/sh/hist/history-ba/history-ba.pdf#page=2) lists both locations on page 1 and requires HIST 32050 and HIST 49091 on page 2. That establishes the role of the courses. The individual books retain their original status. Stark is in the zero-award part of the federal frame.

For Ohio State, the [Columbus department’s autumn descriptions](https://history.osu.edu/course-information/course-descriptions/autumn-2026-undergraduate-course-descriptions) match Anderson’s HISTORY 4795 seminar and its distinctive sequence of case studies. [Corroborating documents](corroboration.tsv) have their own hashes. The syllabus remains the evidence for each reading.

## Reading decisions

- Kennesaw HIST 4495 section 02 requires Schrag’s guide and explicitly makes chapter 7 optional. These uses have separate rows. Toledo HIST 2000 offers a choice of three articles for September 21. Each is marked listed, with the choice in the portion field.
- Texas A&M HIST 280 section 903 names Lu as required in the materials. The calendar lists two different additional books. The rows preserve both sources of information. Bibliographic credits and edition dates are as given by instructors, subject to conflicts in the documents.
- Houston–Downtown’s two HIST 2302 sections say no purchase is required. The full schedules assign portions of *Everyday Stalinism* that differ by one page. Both lists would be missed by reviewing only purchase information.
- Locators named item or block come from the [public syllabus parser](../../../reading-room/source/history/discover-history-syllabi.mjs). A text line is a one-based line of the [follow-up reader’s](../../2026-12-18-history/followup/review.mjs) HTML extraction including its initial blank line. These cover paragraphs alongside structured cells and schedules under other headings. The locator identifies a title or an assignment. Additional portions can appear throughout the same document’s calendar.

## Reproduce the review

Use Node 22 or later from this directory. The first two commands are offline checks against the repository. The next two use a fresh private cache outside the repository and the original public-only listing filter. Keep raw files and candidate text private. For an independent current run use fresh directories and compare the receipts with the stored version. The program rechecks public visibility through the refreshed index before fetching any selected document. A missing or changed listing cannot trigger a document fetch. These direct research copies do not certify native ICU acquisition.

```
node --test portals.test.mjs
node reconcile.mjs
node ../../2026-12-18-history/portals/portals.mjs --index --save /tmp/history-private --output /tmp/history-index
node review.mjs /tmp/history-private research
node review.mjs /tmp/history-private pages
node review.mjs /tmp/history-private changes
node review.mjs /tmp/history-private offline
node review.mjs /tmp/history-private inspect
node review.mjs /tmp/history-private verify
```

The final command verifies the saved index and document digests, changed listings, counts and locator presence against the reviewed snapshot. A later request can have a different digest even when the public results match, for example when the service generates a request ID. The offline check needs the original cache. Replaying a locator does not verify an editor’s interpretation. To recheck the four supporting sources, pass the URL column of [corroboration.tsv](corroboration.tsv), one URL per line without its header, to the follow-up reader with Poppler available.

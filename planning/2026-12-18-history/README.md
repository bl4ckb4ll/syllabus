# Where can someone see what a History major reads?

The [follow-up search](followup/README.md) brings the collection to **2,945 reading records at 167 schools**. It includes a record of each URL checked, two more major examples, and a review of editions for all 644 additional readings.

## First national pass

[Open the Reading Room](../../reading-room/README.md) and select **History majors** for the books. **School coverage** shows the search results for each institution, including the places where we have no books yet. The [coverage table](../../reading-room/web/data/history-coverage.tsv) also works without the site.

The first national pass on December 18, 2026 yielded **2,301 reading records at 81 institutions** in 29 states and DC. One record is a use or listing in a specific section. A text may appear in several classes, as a single assigned chapter or as an optional reference. The [earlier collection](../2026-11-28-history-majors/) includes nine example degree paths and a Chicago collection. This pass adds 71 schools, 120 section examples and 416 reading records. Some sections teach nonmajors as well. A section may have no established place in the current major.

## What remains

The [IPEDS comparison](frame/IPEDS.md) uses the 2024 and 2025 directories and bachelor’s completions under History (CIP 54). It includes institutions reporting second majors or zero awards. Of 1,252 reporting units, 1,245 are in the 50 states or DC and seven are in Puerto Rico or Guam.

| Result for those 1,252 units | Institutions |
| --- | ---: |
| At least one reviewed reading | 80 |
| A search, portal or crawl lead but no reading entered | 205 |
| No lead in those searches and no reading entered | 967 |

Mississippi Valley State has a documented earlier major and readings but no qualifying record in either year. It is the 81st school. The other 4,914 directory units outside this reporting group remain visible as well. Absence from any search tells us little about what an instructor posts. The number of History programs with a publicly readable syllabus remains unknown.

## What the searches found

- [Web queries](discovery/batches.tsv) included all 1,243 distinct school domains across the two directory years for the reporting group. A search service ranked results for up to eight hosts per request. Each of the 156 requests returned results. A host could receive no exposure in its group. [The leads](discovery/hits.tsv) contain 868 distinct URLs on 256 domains, including catalogs, proposals and other false positives. Repeated signals give 931 rows.
- [PDF selection](discovery/sample.tsv) capped each domain at three documents. [The receipts](discovery/receipts.tsv) record 215 attempts across 109 hosts. Text extraction succeeded for 143. A successful extraction may still turn out to be the wrong course. The separately reviewed [UMBC redirect](eastern/redirect.tsv) led to a usable course document.
- [Common Crawl](cc-national/README.md) covered the .edu section of the November 2026 index. The URL filter returned 323 addresses, including some courses on shared hosts. [Index pointers](cc-national/output/pointers.cdxj) allow a separate archive replay. These are leads only.
- [Simple Syllabus](portals/README.md) provided 976 candidate sections from 26 targeted campus searches. We checked 46 public documents at 23 schools. The remaining 930 candidates await review. One published spring 2027 plan is represented by planned readings. The [Wisconsin inventory](wi/README.md) yielded 321 pages, which can each group many offerings.
- [Michigan and Oberlin](midwest/README.md) illustrate two kinds of evidence. Michigan’s eleven books come from publicly indexed syllabus text. The direct request returned 403. Its digest identifies the reviewed extract. The other four course digests identify the HTML responses.

[Campus IDs](campuses.tsv) are editorial matches. The web and crawl columns describe hosts and may overlap across campuses. Portal results are attributed by the reviewed target UNITID. Only the reviewed school mapping can connect a reading to a directory unit. Counts in different discovery columns overlap. A blank lead URL means no example was chosen for display. Course and reading counts include earlier paths and alternatives. They are independent of current search results.

## Check a comparison

At Colorado State the same instructor taught two sections in fall 2022. Both list Engelhardt and Larson. On page 3, [section 002](https://www.libarts.colostate.edu/wp-content/Cimy_User_Extra_Fields/aathomas/file/HIST-151.002-2022-FA-Syllabus.pdf#page=3) calls *The American Yawp* a required textbook. [Section 006 for History majors](https://www.libarts.colostate.edu/wp-content/Cimy_User_Extra_Fields/aathomas/file/HIST-151.006-2022-FA-Syllabus.pdf#page=3) calls it a reference textbook. The [book rows](west/readings.tsv) preserve both labels. At [Hilo](west/courses.tsv) the historiography and methods course lists eight books, including research and writing manuals.

## Reproduce and extend

Run from the repository root using Node 22 or newer. All default checks operate offline.

```
node planning/2026-12-18-history/discovery/domains.mjs check
node --test planning/2026-12-18-history/*/*.test.mjs reading-room/source/history/*.test.mjs
node reading-room/source/history/build.mjs
node reading-room/source/check-shelf.mjs
```

1. Rebuild the directory from the [pinned federal releases](frame/IPEDS.md). Run `node planning/2026-12-18-history/discovery/domains.mjs queries` to list the query and host group for each batch.
2. [survey](discovery/search.mjs) accepts a function returning provider result text for each query. The request includes the host list, 18 results and a 4,600-token response budget. [searchGroup](discovery/domains.mjs) accepts a different provider returning title, URL and snippet objects. The checked-in trail retains requests, result counts, signals and URLs. Rankings can change and the original snippets are omitted. For separately saved provider text named b001.txt and so on, use `node planning/2026-12-18-history/discovery/search.mjs CACHE EMPTY_OUTPUT_DIRECTORY`.
3. Regenerate the PDF list with `node planning/2026-12-18-history/discovery/domains.mjs sample`. In the discovery directory, `node review.mjs sample.tsv CACHE research` requests the public PDFs and prints receipts. Use `offline` instead of `research` to read local copies. The reader uses Poppler pdftotext, up to 60 pages and 12 MiB per response. It records redirects and failed requests rather than following them. The offline run cannot reconstruct HTTP errors from absent files. Keep all source bodies and extracted text outside Git. These direct research copies are separate from native ICU acquisition.
4. Check the campus, heading, course level, status, edition and page. Add reviewed rows to schools.tsv, courses.tsv and readings.tsv in the appropriate collection. Each book ID uses the course ID and physical line in the collection, so append new records without moving earlier rows. The [importer](../../reading-room/source/history/national.mjs) never promotes raw search results. [Coverage](../../reading-room/source/history/coverage.mjs) joins the directory and reviewed work by UNITID.
5. Regenerate the public tables with `node reading-room/source/history/build.mjs --write`. Review any new Archive and reader links and regenerate affiliate URLs using the [book access instructions](../../reading-room/source/history/README.md). Update the reviewed test counts for a changed collection and run all checks.

### Access evidence

Every reading has both searches. The new set has 37 reviewed ISBN links and 139 [title and creator links](access/copies.tsv) for 137 other assignments. Two assignments have separate volumes. The [receipts](access/title-receipts.tsv) link those title candidates to query and response hashes. Recheck edition and pagination before using a scan. Of the 176 new links, 160 carry a restriction flag and the other 16 lack a verified access status.

For an individual collection run `node reading-room/source/history/discover-archive-title.mjs planning/2026-12-18-history/west/readings.tsv --save CACHE` and use `--offline CACHE` for replay. The [phone comparison](../../reading-room/source/history/review-phone.mjs) suggests candidate texts for human review. A title word alone can confuse *The African American Odyssey* with Homer. The 14 new mappings and two earlier Northup assignments bring the phone total to 83 course records. The reader may use a different translation or omit editorial notes.

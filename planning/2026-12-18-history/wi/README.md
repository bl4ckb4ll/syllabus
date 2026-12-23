# University of Wisconsin–Madison History

The [department library](https://history.wisc.edu/syllabi-library/) links six undergraduate ranges. Some course links point to an older URL structure. The department’s [page sitemap](https://history.wisc.edu/wp-sitemap-posts-page-1.xml) supplies 321 History course-page candidates across 308 course numbers in those ranges. The [inventory](inventory.tsv) joins 316 URLs to labels by their final path component. Five lack a matching label. These pages can cover multiple terms or have no retrievable PDF. Count dated offerings separately.

## Reproduction

[INPUTS.tsv](INPUTS.tsv) records SHA-256 for the indexes, sitemap and major catalog retrieved December 18, 2026. The local review used direct public-page research and Node 24.24.0. Several course pages returned HTTP 202 with empty bodies. Publicly indexed copies of those pages supplied PDF links. For example, follow the [101 library](https://history.wisc.edu/syllabi-library/syllabi-library-history-hsmt-100-199/history-101-american-history-to-the-civil-war/) to Fall 2022 and Fall 2024. The active PDF links use /sites/861/. Older /sites/202/ copies returned 404 on recheck.

For offline verification put the exact responses in a cache under the input filenames, plus the 12 course PDFs under their original basenames. The parser checks digests before emitting any rows. Changed responses require new review. Source bodies stay outside the repository. No native ICU acquisition or checked Ithon result is claimed.

```
node --test discover-uw.test.mjs
node discover-uw.mjs /path/to/cache --verify-pdfs
```

The 12 syllabus documents in [courses.tsv](courses.tsv) each returned HTTP 200 and contain PDF bytes. The 51 [reading records](readings.tsv) come from manual review. Page numbers refer to the PDF. Line numbers start at one on each physical page of Poppler 25.03.0 `pdftotext -layout` output, counting blank lines. A book row may represent just a chapter. The selected books omit many articles, reserve packets and student research choices. The 101 textbooks illustrate variation across professors, while the two 201 sections cover different historical questions.

## Degree coverage

The [History BA guide](https://guide.wisc.edu/undergraduate/letters-science/history/history-ba/#requirementstext) requires 30 credits and four of eight geographic categories. One example assigns 115 to European and chronological breadth, 277 to African, 103 to Central or East Asian and 393 to U.S. history. A course can fill just one geographic category. One section of 201 must precede 600 in this example. Admission to 600 needs consent, and 600 cannot cover breadth. Historical course offerings from 2020 to 2026 cannot establish a single student’s schedule or residency, an applicable catalog, GPA or admission to a section. Alternate 101 or 201 sections are separate choices. The 307 syllabus gives a malformed ISBN for Knapp, so the record retains its publisher location and year only.

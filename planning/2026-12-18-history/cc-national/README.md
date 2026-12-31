# History leads from the November 2026 Common Crawl index

[CC-MAIN-2026-47](https://data.commoncrawl.org/cc-index/collections/CC-MAIN-2026-47/indexes/cluster.idx) gave us 323 distinct URLs worth checking. They match 29 institution identifiers (UNITIDs), with 335 institution–URL pairs due to shared domains. A capture only tells us what URL Common Crawl indexed. A person still needs to check the campus, degree, course level, syllabus, and assigned readings.

| Institution group | UNITIDs | Outside .edu | No matching index rows | Rows but no URL lead | With URL leads | Institution–URL pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| History bachelor’s reporting row in 2024 or 2025 | 1,252 | 2 | 0 | 1,233 | 17 | 294 |
| Neither year has that row | 4,915 | 1,245 | 104 | 3,554 | 12 | 41 |

The [IPEDS frame](../frame/) counts a History reporting row even when it lists zero completions. The second group lets us check for programs the first group could miss.

## Follow a lead

1. Find the UNITID in [counts.tsv](output/counts.tsv). The `captured` field counts all matching index entries, including redirects and failures. The three lead columns count distinct URLs within the institution.
2. Read [candidates.tsv](output/candidates.tsv) for that UNITID. A value above one in `shared_units` means multiple schools match the same domain. A review must resolve which campus actually offers the course.
3. Use `pointer_line` to look up the original [CDXJ record](output/pointers.cdxj). To locate it in the archived index itself, use `range_no` in [ranges.tsv](output/ranges.tsv), retrieve those bytes, decompress the concatenated gzip members, and read `record_no`. Both line numbers start at one.
4. To recover the archived response, the [Ithon replay instructions](../../../parsers/COMMON-CRAWL-WARC.md) describe using the CDXJ filename, offset, length and digest. The index receipts here cover only the index. This run did not download the web archive responses or verify that pages are still publicly readable.

## Search limits

A hostname matches the longest dot-delimited suffix from either annual directory. Generic front-door labels such as `www2` or `web` on a primary .edu domain are removed. Campus-specific subdomains remain distinct. Shared domains can inflate counts. Vendor sites, other top-level domains, unlisted hostnames and unindexed pages can fall outside this search.

[cc-extract.mjs](cc-extract.mjs) screens URL keys, limits leads to HTTP 200 captures and drops login and credential patterns. [cc-join.mjs](cc-join.mjs) checks History course codes or department paths and syllabus or reading-list markers. It also retains some course-numbered documents for review and recognizes MIT OpenCourseWare’s 21H courses. It favors the latest matching capture of each exact URL. A course file may be a proposal or handout. Graduate work, unrelated course codes and archival copies can pass the filter. Generic filenames and many course portals will be missed.

## Reproduce

From this directory, run the checks locally with Node.js 22 or newer.

```
node --test cc-national.test.mjs
```

To repeat discovery, allow about 2 GB for the cache outside the repository.

```
node cc-ranges.mjs /tmp/history-cc-cache
node cc-extract.mjs /tmp/history-cc-cache
node cc-join.mjs /tmp/history-cc-cache /tmp/history-cc-results
```

[cc-ranges.mjs](cc-ranges.mjs) pins a SHA-256 checked slice of the [Common Crawl CDXJ index](https://commoncrawl.org/cdxj-index). The cluster rows bracket the reversed-host prefix `edu,`. The earlier block may contain the first .edu entries. The first block beyond that prefix gives the upper boundary. Contiguous gzip members are grouped into requests of at most 64 MiB. The 29 data ranges span 6,521 members in `cdx-00175.gz` through `cdx-00177.gz`. Of 19,562,061 records in those blocks, 19,561,974 have that prefix.

Each range has a local success or failure receipt. A success requires HTTP 206, the requested byte positions and exact length. The cache reader checks the saved SHA-256. Downloads run sequentially and stop on 403, 429 or three consecutive failures. Missing data prevent a complete report. Reuse the cache to resume. Compare regenerated tables with [output](output/), allowing for new acquisition times in the range receipts.

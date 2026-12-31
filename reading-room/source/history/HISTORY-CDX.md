# Finding history syllabi in Common Crawl

Run these commands from the repository root with Node 22 or later. The examples write fresh directories. The offline command processes a saved NDJSON or CDXJ response. The Reed fixture contains four homepage captures and should yield zero course candidates.

```
node --test reading-room/source/history/history-cdx.test.mjs
node reading-room/source/history/history-cdx.mjs offline reed-384 parsers/fixtures/common-crawl/reed-20260906235851/index-response.ndjson reed-control
node reading-room/source/history/history-cdx.mjs fetch reed-220 CC-MAIN-2026-39 reed-220-page-0 0
```

Choose a [crawl ID](https://index.commoncrawl.org/collinfo.json) and one target. The optional last argument for `fetch` selects a zero-based page. Each invocation requests a single [CDX index](https://index.commoncrawl.org/) page with a status filter, URL pattern and 100-row limit. This can miss pages with generic filenames, other domains, encoded names or conflicting years. A capture date alone says nothing about when a class met. A zero count applies only to the search performed. An HTTP error stops the lookup unless the index explicitly reports no captures for the requested domain.

| Target | Evidence to look for |
| --- | --- |
| `reed-384` | David Garrett, The Mexican Revolution, Fall 2011, CRN 11053 |
| `reed-220` | Douglas Fix, Late Imperial China, Spring 2012, CRN 31085 |
| `mvsu-432` | Micah Rueber, History of Mississippi, Spring 2018 CRN 20134 or Fall 2019 CRN 10576 |
| `chicago-29803` | HIST 29803 Historiography, term to be established |

`candidates.json` records the source evidence lines, input file or request URL, response SHA-256, and each matching capture’s source line, replay input hash, WARC URL and byte range. Preserve the saved response alongside it. For each promising result, verify the HTTP 206 range and its exact length independently. Pass that range and its `row-N/index-record.json` to the [checked replay reader](../../../parsers/COMMON-CRAWL-WARC.md). Inspect the recovered document for the course, instructor, term and actual reading instructions before adding an assignment. The search leaves the Reading Room tables untouched.

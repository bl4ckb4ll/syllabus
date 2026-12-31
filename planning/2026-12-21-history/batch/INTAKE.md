# Public section intake on December 21, 2026

The [earlier reconciliation](../portals/reconciliation.tsv) marked 894 of the original 976 sections unreviewed. We excluded the original 46 samples and the next 36 reviewed sections, including one with individual research lists. We accepted the [22 reviewed capitalization and punctuation changes](../portals/index-changes.tsv) for Texas A&M University–Corpus Christi. Each other change or removal stops that section before retrieval.

We refreshed all [28 public index pages](portal-index.tsv) across 26 queries using the earlier visibility and pagination checks. They returned 4,222 index items, of which 976 met the original public-section criteria. Every pending ID matched its expected listing. All [894 public section documents](receipts.tsv) yielded extractable HTML. The earlier syllabus parser found 27,906 candidate blocks in 893 documents. A block can be a calendar date, instruction, unrelated paragraph or a group of works. A digest proves which document we inspected. Assignment status still requires a reading judgment.

The [instructor sample](instructors.tsv) records one named instructor from the section body where supported, including secondary instructors. It leaves eleven sections uncredited. A name does not establish sole responsibility, the campus or the person assigning a particular item. The public index editor field is insufficient. Each locator is one-based in the earlier [text extractor](../../2026-12-18-history/followup/review.mjs), including any initial blank line. Repeated whitespace is collapsed before matching names.

## Reproduce

Use Node 24.24.0 from this directory. Set CACHE to a new private directory outside Git and OUT to a separate empty output directory. The tests use only checked-in tables.

```
node --test acquire.test.mjs
node acquire.mjs "$CACHE" research "$OUT"
node acquire.mjs "$CACHE" verify
```

The research pass starts with the largest hosts. It uses up to ten hosts at once, one document per host at a time, and at least 850 ms between section request starts on each host. The earlier anonymous downloader limits each section to 12 MiB, uses a timeout and follows no redirects. An interrupted pass can reuse its cache. Use a fresh cache to check current visibility. The cache keeps private research copies of index pages, original bodies and text extracts. Only the two intake tables go into OUT. The instructor names were reviewed separately.

To regenerate both tables without network access, use the same cache and a different empty output directory with `node acquire.mjs "$CACHE" offline "$OTHER_OUT"`. The verify command compares the cached results with the checked-in tables and checks all instructor locators. A fresh run can yield changed hashes even when the visible fields agree. Investigate changes before updating receipts. This is direct research intake, separate from native acquisition acceptance.

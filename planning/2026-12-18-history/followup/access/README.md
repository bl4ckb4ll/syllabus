# Access checks for the 644 follow-up readings

Every reading has Archive and AbeBooks searches. The [review ledger](review.tsv) records all 644 decisions. We accepted 76 [ISBN results](isbn-receipts.tsv) and 326 [title and creator results](title-receipts.tsv) for 399 readings. Grant at Hanover and Equiano at Rutgers–New Brunswick and Chattanooga each have separate links for two volumes. These 402 links point to 365 distinct catalog items. Archive flagged 310 links as restricted. Access to the other 92 remains unverified. Check the translator, edition and pagination before assigning a copy.

## Replay Archive searches

Run from the repository root after [building the tables](../../../../reading-room/source/history/README.md#rebuild-the-tables). This example selects the `local` collection. Substitute another `folder` from the ledger to check its batches. Preserve row order and course IDs.

```sh
awk -F '\t' 'NR==1 || index($13,"/followup/local/readings.tsv#L")' reading-room/web/data/degree-path-readings.tsv > /tmp/local.tsv
node reading-room/source/history/discover-archive.mjs /tmp/local.tsv --save /tmp/history-cache > /tmp/isbn.tsv
node reading-room/source/history/discover-archive-title.mjs /tmp/local.tsv --save /tmp/history-cache > /tmp/title.tsv
node reading-room/source/history/discover-archive-title.mjs /tmp/local.tsv --isbn-misses /tmp/isbn.tsv --save /tmp/history-cache > /tmp/fallback.tsv
```

For a local replay replace each `--save` with `--offline` and use the same cache. [Queries](queries.tsv) records all 91 requests. The `query` column is the SHA-256 of the URL, and `hash` is the SHA-256 of the response bytes saved as `<query>.json`. Response bodies stay outside Git. Archive results may change between live runs. Every saved batch was replayed offline and compared with the original candidates.

- The ISBN search covered 141 readings. Three had results we declined. The Northrup ISBN returned *Rab and His Friends*. The Foner records did not establish the required second volumes.
- For 62 explicit ISBN misses, 61 had usable title and creator terms. The fallback search found 26 accepted matches. A network failure or a declined match cannot trigger this pass.
- For 503 readings without a usable ISBN, the title search covered 471. New Mexico’s printed number for Cronon identifies Gross’s *Neighbors*. The syllabus locator preserves the number and the [link](copies.tsv) uses a 2003 Cronon record.
- In the ledger, `no_match` means the search returned no candidates, `declined` means none were accepted, and `no_terms` means there was too little information to run the title search. A dash marks an empty field. A missing link leaves the general search available.

## AbeBooks and the phone reader

Use the [offline Grease and AZ build](../../../../reading-room/source/history/README.md#build-the-abebooks-links) to regenerate affiliate links. We checked the destination and affiliate account for all 644 links. There are 141 ISBN searches, 472 author and title searches and 31 title-only searches.

Use [the pinned reader catalog](https://github.com/Ashtray-Archer/sms-book-reader/blob/169136b01f998f86db525acd6604bf8aac7d8860/cmd/remote-reader/books.json) for this comparison.

```sh
awk -F '\t' 'NR==1 || index($13,"/followup/")' reading-room/web/data/degree-path-readings.tsv > /tmp/followup.tsv
node reading-room/source/history/review-phone.mjs /tmp/followup.tsv /path/to/sms-book-reader/cmd/remote-reader/books.json reading-room/web/data
```

We linked 24 assignments and left three suggestions out. Hine’s *The African American Odyssey* and Justin Martyr’s *First Apology* refer to different works. *The Essential Iliad* is abridged. For an older Grinnell assignment, [page 5 of the syllabus](https://www.grinnell.edu/sites/default/files/docs/2023-03/HIS-100-03-FA22-Syllabus-Maynard.pdf#page=5) assigns Gilman’s *The Yellow Wallpaper* from *The Textile Reader*, pp. 305–314. The phone command opens Gilman’s story.

For these 25 links, [source checks](phone-sources.tsv) record byte lengths, Git blob IDs and the presence of each catalog start marker. All 13 texts matched. [The proposed reader revision](https://github.com/Ashtray-Archer/sms-book-reader/commit/135deb39e5de617dddacaa527fca10dbe33d0747) retained their keys, sources and start markers. The reader may use another translation or omit notes. No SMS was sent.

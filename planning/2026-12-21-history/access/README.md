# Copies for the December 21 History additions

All 284 new records have Internet Archive and AbeBooks searches. The [review ledger](review.tsv) covers required, optional and other listed materials. Its decisions concern available editions. Course status and assigned portions stay in the [recovered readings](../recovery/readings.tsv) and [portal readings](../portals/readings.tsv).

| Collection | Readings | Readings with reviewed Archive links | Archive links | Links to phone texts |
| --- | ---: | ---: | ---: | ---: |
| Recovery | 119 | 75 | 75 | 6 |
| Portals | 165 | 57 | 58 | 0 |
| Total | 284 | 132 | 133 | 6 |

## Internet Archive

The [133 links](copies.tsv) point to 120 different catalog items. Dickens’s *American Notes* has separate links for each volume. The Archive flagged 110 links as restricted. Access to the other 23 remains unverified. A different edition can help identify a work while changing its translation, pagination or documents.

The [accepted matches](matches.tsv) include 22 from ISBN queries, 95 from title and creator queries, and 16 from title and creator queries after confirmed ISBN misses. The last search runs only when **all** valid ISBNs for that reading return no matches. The program stops on a failed or incomplete request. A rejected ISBN result cannot trigger the fallback.

There were 129 readings without a match and 13 without usable search terms. We declined candidates for ten readings. The two Ohio State listings for Jiang illustrate the distinction. The result for *The Great Ming Code* was a study of the code, which belongs under the next reading. The set-level ISBN for *Of the People* could not establish which volume the scan contained. Three accepted ISBN results omit the editor in the search response. Their copy notes preserve the omission.

## Reproduce the search

Run from this directory with Node 22 or newer. Replace PRIVATE_DIRECTORY with a path outside Git. Each command prints the candidates for editorial review. The program uses the Reading Room’s [ISBN lookup](../../../reading-room/source/history/discover-archive.mjs) and [title lookup](../../../reading-room/source/history/discover-archive-title.mjs). Save the two printed tables privately if you need to inspect them again.

```
node lookup.mjs portals --save PRIVATE_DIRECTORY
node lookup.mjs recovery --save PRIVATE_DIRECTORY
node lookup.mjs portals --offline PRIVATE_DIRECTORY
node lookup.mjs recovery --offline PRIVATE_DIRECTORY
node --test access.test.mjs
```

The cache stores response bytes under the SHA-256 of each request URL. The save mode reuses existing files, so start with a fresh directory for a new survey. Offline mode reads only that cache. The two per-collection query tables in the cache record the URL and both digests. The original [39 receipts](queries.tsv) keep the request order within each collection. Rerunning live searches can change both metadata and hashes.

With the original private cache, the following checks compare all responses, candidate counts, search methods and accepted records with this review. The three offline tests above work without the cache.

```
node lookup.mjs portals --check PRIVATE_DIRECTORY
node lookup.mjs recovery --check PRIVATE_DIRECTORY
```

Review the section, role, creator, title, edition and volume before changing any decision. Keep the query and response hashes together. Record each accepted hit in matches.tsv, preserve its access flag in copies.tsv and update review.tsv. Only the reviewed copy rows enter the Reading Room.

## Bookshop and keypad reader

The [offline affiliate build](../../../reading-room/source/history/README.md#build-the-abebooks-links) reproduced the 2,945 earlier destinations and generated 57 ISBN searches, 214 title and author searches and 13 title-only searches. The complete table matched a second build using [Grease](https://github.com/dilapidated-shed/grease/tree/11617fc340ac84b875bc290c99b24ac865a6ef1b) and its [pinned reference interpreter](https://github.com/dilapidated-shed/oils/tree/f10a8a246d0b30e24becd6d3a46b7ac5254f1cfb) with [AZ](https://github.com/Ashtray-Archer/az/tree/249c02b5669c1f6c9682fa5848b1b946e147a7ce). Prices and stock were not checked.

For the [phone comparison](../../../reading-room/source/history/review-phone.mjs), select rows whose provenance starts with `planning/2026-12-21-history/` from degree-path-readings.tsv. Keep the header. Use the [pinned keypad catalog](https://github.com/Ashtray-Archer/sms-book-reader/blob/169136b01f998f86db525acd6604bf8aac7d8860/cmd/remote-reader/books.json) and the Reading Room data directory. The [eight candidates](phone-sources.tsv) retain the source URL, byte count, Git blob identifier and starting-marker check. Six were linked. The Messiah syllabus links the opening passages of Herodotus and Thucydides. The corresponding phone texts start later, so both were excluded. No SMS was sent.

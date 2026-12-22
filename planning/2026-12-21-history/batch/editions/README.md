# Checking editions for the portal expansion

[The editorial ledger](review.tsv) keys each approval by the exact title, author credit, edition and ISBN printed in [readings.tsv](../readings.tsv). Repeated uses of the same book remain separate. Phone links also require the reviewed portion. A listing under an optional or mixed heading retains that status. The availability of a copy says nothing about whether a student was required to read it.

## What the evidence field identifies

| Method | Evidence | Limits |
| --- | --- | --- |
| isbn | SHA-256 of an Archive query URL, with the confirmed ISBN-13 in code | A shared ISBN for a set cannot identify the assigned volume by itself. |
| title | Query digest for a search by title words and creator where no valid ISBN was available | A different edition may have different pagination or a different translation. |
| fallback | Title search digest following an explicit miss for every valid ISBN | A rejected ISBN result does not trigger this search. |
| earlier | Earlier Reading Room ID with a specific Archive result | The copy has its own publication date and access status. |
| syllabus | Identified course and link location in [sources.tsv](sources.tsv) | The linked printing can have a different ISBN. The Archive metadata response goes in the private cache as its SHA-256 followed by .json. |
| publisher | OpenStax or American Yawp page | The live edition can differ from a historical syllabus. The original History build already handles some Yawp titles. |
| phone | Previous reading or work ID with a reviewed phone text | Check the listed opening passage, editorial notes and translation before relying on it. |

[The receipt table](queries.tsv) identifies response bytes for accepted catalog records. Restricted links can require a login or borrowing. Unverified access carries no claim that a book opens freely. The [output links](copies.tsv) retain each flag. Alternate editions are identified by their own year where known. The [phone table](phone.tsv) contains edition keys only. No messages were sent.

Some false matches matter. The African-American Odyssey cannot be read through Homer’s Odyssey. A graphic novel of Homer also needs its own edition. The truncated phone texts for Herodotus and Thucydides cannot guarantee the unspecified extracts. For Eric Foner’s Give Me Liberty, an Archive search can return both volumes for the same ISBN. We used volume-specific metadata where available.

## Reproduction

Run from this directory with Node 24. Keep a private cache outside this repository. The first two commands verify the current ledger and the Reading Room integration. The third checks the reviewed result metadata against the original private responses, when available.

```
node lookup.mjs --check ../readings.tsv
node --test lookup.test.mjs
node lookup.mjs --check ../readings.tsv PRIVATE_DIRECTORY
```

For fresh research, the following commands write private candidates and query receipts. The initial searches used draft material lists in waves, so regrouping the readings changes request hashes and candidate row numbers. To reproduce a particular query use the complete URL in queries.tsv. Only a response with the recorded digest recreates that observation. Landing pages and catalog results can change over time.

```
node search.mjs --save PRIVATE_DIRECTORY ../readings.tsv --titles > PRIVATE_DIRECTORY/candidates.tsv
node search.mjs --offline PRIVATE_DIRECTORY ../readings.tsv --titles > PRIVATE_DIRECTORY/replay.tsv
```

Omit `--titles` for ISBN searches alone. For a new cache, create the directory before redirecting the output. The script uses the Reading Room’s existing ISBN check digits, request shapes and title fallback rules. A fresh search cannot add links by itself. Review creator, title, volume and apparent edition before changing the ledger, then run `node lookup.mjs --write ../readings.tsv`. Rebuild the History tables and replace only these reading IDs in the master phone link table. The [earlier phone review](../../access/README.md) documents the pinned catalog and the passage checks.

For the Ohio State selection of *The Decameron*, [the Archive item](https://archive.org/metadata/decameron01boccuoft) identifies volume 1 and credits James Macmullen Rigg. Its printing is undated. The metadata response SHA-256 was `3d18d5f542fac3cfbdc45f3e08756c2ef08f6af1e4bfa5b597c7b2c901b30bfa`.

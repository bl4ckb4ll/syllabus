# Philosophy in the Reading Room

Open **Philosophy** in the navigation or use #philosophy. Try searching for Crito under All documents at MIT. Spring 2016 recommended the Grube translation. Fall 2025 required Jowett. Use the school coverage filter for schools without dated readings.

## Reading Hegel

[Read the selection on GitHub](https://github.com/bl4ckb4ll/blackball/blob/7d437e08ee0f311f60c7b38b7f1c100c9c957074/sources/g-w-f-hegel/philosophy-of-right/README.md) or open it in the full Reading Room under **Philosophy**. The course entry for Oregon PHIL 607, week 7, links to the same selection. The syllabus covers the preface, introduction and §§1–274 and permits different editions. Blackball chose the four main paragraphs and an excerpt from the remark on §253. The working English translation and short answers are AI-assisted editorial work. The source page gives the German transcription, corrections and instructions.

Save the address after choosing a passage and a view. The following fragments work with the full Reading Room and its offline HTML build. The separate History site omits the philosophy tables.

| Fragment | Result |
| --- | --- |
| `#philosophy/hegel-right/253/read` | What can a member take for granted? Read both versions. |
| `#philosophy/hegel-right/252/first` | Stop at the first full stop followed by whitespace, or the end. |
| `#philosophy/hegel-right/253r/last` | Keep the last sentence of the selected part of the remark using the same rule. |
| `#philosophy/hegel-right/254/words-g` | Keep words beginning with G. Try *Gef* to see the two mentions of danger. |

The sentence rule fits these paragraphs and can split an abbreviation elsewhere. A word starts with a Unicode letter and continues through letters and combining marks. The filter compares lowercased NFC forms, preserving the written words, order and repetitions. It operates independently on each language. Only the passage enters the filter. Open **Compare with full text** to see what dropped out.

The [passage importer](import-passages.mjs) takes the root of the linked Blackball checkout as its sole argument. It verifies the dossier digest before regenerating [the five rows](../../web/data/philosophy-passages.tsv). The tests bind the output to the scheduled reading ID and exercise a saved link in the single-file build. This import is independent of the historical course and program replay below.

## Evidence

The [reviewed input](https://github.com/bl4ckb4ll/blackball/tree/695cd515e83f237dc448da1639da0d8319a0706e/education/philosophy/readings) records 357 original IDs, including eight aliases, and ten linked MIT schedules. [Flexible Pipes](https://github.com/isomorphisms/flexible-pipes/tree/646f49aff27a4e5ee84215d896bf816a39220a5b/scripts/philosophy/readings) owns retrieval, extraction and replay. The import uses their validated output. Admission to the repository’s canonical root shelf, ICU capture and checked-Ithon extraction are separate decisions.

The 4,835 assignment records cover 256 dated documents at 68 schools. 4,659 records are supported by original syllabus bytes or their linked schedules. Another 176 have newly reviewed source versions. Of 93 documents outside the dated assignment count, 20 are dated offerings with no definite title established as assigned. The remaining 73 include undated material, samples, drafts, outlines, alternate versions and unresolved or out-of-scope documents. A matching title across several meetings may have several records. Some assignments remain untranscribed. No degree path is reconstructed here.

The code matches filter compares literal course identities against separate catalog evidence. 47 dated documents with readings have a reviewed match to a major rule, 36 to general education, and nine to both. The same number may have changed meaning across years. Review the year, track, campus and note. Indexed-only rules carry a warning. Unlisted matches remain open.

## Import and checks

Run from the Syllabus checkout. PHIL points to the absolute Blackball education/philosophy/readings directory. ABE points to [AZ bin/abe at 249c02b](https://github.com/Ashtray-Archer/az/blob/249c02b5669c1f6c9682fa5848b1b946e147a7ce/bin/abe). SMS points to [the pinned book catalog](https://github.com/Ashtray-Archer/sms-book-reader/blob/169136b01f998f86db525acd6604bf8aac7d8860/cmd/remote-reader/books.json). PRIVATE is a new local working directory.

```
node reading-room/source/philosophy/build.mjs "$PHIL"
grease reading-room/source/history/abe-links.grease reading-room/web/data/philosophy-readings.tsv reading-room/web/data/philosophy-links.tsv "$ABE"
node reading-room/source/history/discover-archive.mjs reading-room/web/data/philosophy-readings.tsv --save "$PRIVATE/ia" > "$PRIVATE/candidates.tsv"
node reading-room/source/history/review-phone.mjs reading-room/web/data/philosophy-readings.tsv "$SMS" reading-room/web/data > "$PRIVATE/phone.tsv"
node --test reading-room/source/philosophy/*.test.mjs
node reading-room/source/check-shelf.mjs
node reading-room/source/history/standalone.mjs "$PRIVATE/Philosophy.html" --philosophy
```

The [history access implementation](../history/README.md) supplies ISBN normalization, Archive.org lookup, the offline Grease + AZ affiliate builder, the SMS candidate screen and the shared browser rendering code. A run may be split into ordered batches with the same header and concatenated under one header. Never accept an edition by title matching alone. Keep accepted phone and Archive tables separate from discovery. After changing inputs, review the generated candidates before updating these two tables. The tests verify the reader IDs, source relationships, catalog joins, ISBN decisions and decoded affiliate targets.

All 6,136 records include both searches. An article or excerpt may require a collection. A checksum-valid ISBN from the stated edition takes precedence for AbeBooks. [Archive review](archive-review.tsv) records 466 candidates for 395 reading IDs, including disagreements about volumes, publishers and translations. The 298 links point to 97 catalog items. All are access restricted. An anthology record does not prove the presence or pagination of an excerpt. Archive search results may change. Use --offline in place of --save with the local response directory to replay the same results.

Of 97 phone candidates, 87 have a reviewed connection and 68 of those are dated assignments. Examples rejected include Epicurus’s letter to Herodotus, Xenophon’s defense of Socrates and Simone Weil’s essay on the Iliad. The reader shows its own edition and opening point. A draft opens locally. Sending a message or validating a reader installation is outside these tests.

## Compare major requirements

Open **Philosophy → Compare philosophy curricula**. A comparison such as `#philosophy/curricula/wayne.edu/mit.edu` can be bookmarked. Use the evidence filter to separate program outlines, selected rules, dated or undated catalog evidence, indexed sources, code matches with readings, and gaps. The reporting unit section distinguishes a missing row from an explicit zero. Some sources are historical or unavailable on revisit. The index includes 506 schools with some major evidence. Only 21 have a major-code match to a dated syllabus with reading records.

Use [this Blackball revision](https://github.com/bl4ckb4ll/blackball/tree/695cd515e83f237dc448da1639da0d8319a0706e/education/philosophy) or a compatible later snapshot. Keep `curricula` alongside `readings` for the import above. [Rebuild the frame, index and gaps in Flexible Pipes](https://github.com/isomorphisms/flexible-pipes/tree/c3c9034d558e7248a328e96c261ac3a014622a93/scripts/philosophy/curricula). The frame uses the philosophy bachelor’s code 38.0101. The book tables require no change for a catalog-only update.

```
node reading-room/source/philosophy/build.mjs "$PHIL"
node --test reading-room/source/philosophy/*.test.mjs
node reading-room/source/history/standalone.mjs "$PRIVATE/Philosophy-curricula.html" --curricula
```

Verify the downloaded edition offline. Try the two schools above, open a matched course at MIT, and search the readings for Crito. The curriculum downloads include the 383 new outlines in majors.tsv and the earlier individual observations in programs.tsv. Neither table converts a degree rule into an assignment.

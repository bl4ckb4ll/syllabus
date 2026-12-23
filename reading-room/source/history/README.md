# Finding the books in a history major

The [first national search](../../../planning/2026-12-18-history/README.md) added 71 schools. The [follow-up](../../../planning/2026-12-18-history/followup/README.md) checked 613 distinct URLs, added 86 more schools and recorded which places still lack evidence. The initial examples come from the [ten-school collection](../../../planning/2026-11-28-history-majors/README.md). Each [reading](../../web/data/degree-path-readings.tsv) points to the institution’s evidence in `source`, a page or section in `locator` and the repository file and line in `provenance`. A reading is one recorded use in a course. Repeated assignments retain their own dates, portions and editions.

The [December 21 investigation](../../../planning/2026-12-21-history/README.md) added 21 schools, 284 reading records and separate evidence for major requirements. [curriculum.mjs](curriculum.mjs) joins the outlines and reviewed course roles to the directory by UNITID. An assignment at a school can remain outside the major.

The [full portal review](../../../planning/2026-12-21-history/batch/README.md) records an outcome for every one of the remaining 894 sections. Compare changes to [snapshot.json](snapshot.json) against the ledger before admitting new totals. Its counts arrays hold sections with readings, all readings, explicit assignments and explicit assignments in courses with a major role.

## Find a syllabus

Run the commands from the repository root with Node 22 or newer. The three Simple Syllabus searches use public documents only. The list command retrieves the index. Specifying a section retrieves its materials and calendar entries. Keep the response cache outside the repository.

```
node reading-room/source/history/discover-history-syllabi.mjs fsu --list
node reading-room/source/history/discover-history-syllabi.mjs usf --term 'Fall 2026' --list
node reading-room/source/history/discover-history-syllabi.mjs miami --section 'HST 362 A' --save /tmp/miami-history
node reading-room/source/history/discover-history-syllabi.mjs miami --section 'HST 362 A' --offline /tmp/miami-history
```

For Miami HST 362 A, search the returned rows for Chalmers. The October 7 and 12 entries assign two pamphlets in the same page range of Offutt. Preserve the shared range. For HST 450D A, match the week 11 excerpt to [Taylor’s chapter](https://academic.oup.com/north-carolina-scholarship-online/book/15512/chapter-abstract/170185948). The [reviewed additions](miami-calendar.tsv) record which titles the calendar supplies directly. Two additional leads remain outside the reading count, the [week 1 preface](https://www.penguinrandomhouse.com/books/669854/white-women-by-regina-jackson-and-saira-rao/readers-guide/) and [week 12 chapter](https://doi.org/10.18574/nyu/9780814790380.003.0017).

For missing historical offerings, [search Common Crawl](HISTORY-CDX.md). The CDX finder records the query, response digest, offsets and candidate URLs for the [existing Ithon WARC reader](../../../parsers/COMMON-CRAWL-WARC.md). The checked Reed homepage fixture exercises the index format. The narrow searches in this pass found no new syllabi. Some broader queries returned HTTP 502. Neither an empty page nor a failed request establishes that no syllabus exists.

Other intake sources include university PDFs, bookshop adoptions, professor sites and catalog archives. The [Grinnell](../../../planning/2026-11-28-history-majors/grinnell/README.md), [Mississippi](../../../planning/2026-11-28-history-majors/third-pass/mississippi/README.md), [Reed](../../../planning/2026-11-28-history-majors/third-pass/chicago/reed-path/README.md), [MIT](MIT.md), [USF](USF.md) and [Yale](../../web/data/yale-provenance.md) notes document those searches. A person still has to check the section, reading status, edition and extent. The code does not reproduce every earlier manual source search.

## Rebuild the tables

```
node reading-room/source/history/build.mjs
node reading-room/source/history/build.mjs --write
node reading-room/source/check-shelf.mjs
node --test planning/2026-12-18-history/*/*.test.mjs planning/2026-12-21-history/*/*.test.mjs planning/2026-12-21-history/batch/editions/*.test.mjs reading-room/source/history/*.test.mjs reading-room/source/check-open-study.mjs
node reading-room/source/history/standalone.mjs /tmp/Blackball-history.html
```

The first command checks for drift. The second rewrites the five degree tables, school coverage directory, national index, major outlines and course matches. [national.mjs](national.mjs) imports reviewed sections. [major-examples.mjs](major-examples.mjs) checks the distribution of credits for Monticello and Chattanooga, including each missing course. [coverage.mjs](coverage.mjs) records search results separately. The three edited selections for Grinnell, Florida State and Miami and their copy annotations are retained as inputs. [intake.mjs](intake.mjs) joins other sections to the existing source tables. [mit.mjs](mit.mjs), [yale.mjs](yale.mjs) and [usf.mjs](usf.mjs) handle their school-specific rules. Keep the reviewed source tables append-only where possible. Recheck line anchors and IDs before moving rows. The standalone command writes a new file containing the same HTML, scripts, data, local texts and fonts. Reader accounts and hosted study services stay online.

## Find an edition

The [December 21 book review](../../../planning/2026-12-21-history/access/README.md) covers the 284 new records, alternate editions and restricted items.

See [the national access review](../../../planning/2026-12-18-history/README.md#access-evidence) and [the follow-up checks](../../../planning/2026-12-18-history/followup/access/README.md) for all three Archive searches, accepted candidates and phone catalog matches.

```
node reading-room/source/history/discover-archive.mjs reading-room/web/data/degree-path-readings.tsv --save /tmp/history-archive > /tmp/archive-candidates.tsv
node reading-room/source/history/discover-archive.mjs reading-room/web/data/degree-path-readings.tsv --offline /tmp/history-archive > /tmp/archive-replay.tsv
```

The lookup validates check digits, normalizes ISBN-10 and ISBN-13, then checks each returned identifier. Review creator, title, volume and year before adding a link to [the accepted list](../../web/data/degree-path-archive.tsv). The same ISBN can refer to multiple volumes of a set. The initial run found 221 candidates for 181 reading records. Manual review retained 168 links to 158 items. Archive.org flagged 167 of the 168 links as restricted. The remaining record lacks a flag. Further editions from syllabi and direct title searches are in [the copy notes](../../web/data/degree-path-copies.tsv).

## Build the AbeBooks links

Run with Grease, jq and a trusted checkout of [AZ at 249c02b](https://github.com/Ashtray-Archer/az/tree/249c02b5669c1f6c9682fa5848b1b946e147a7ce).

```
grease reading-room/source/history/abe-links.grease reading-room/web/data/degree-path-readings.tsv reading-room/web/data/degree-path-links.tsv /path/to/az/bin/abe
grease reading-room/source/history/abe-links.grease reading-room/web/data/works.tsv reading-room/web/data/work-links.tsv /path/to/az/bin/abe
```

The batch uses AZ’s offline `abe link` function and the public Impact ID 349003. A valid ISBN takes precedence over title and author. No visitor has to supply a key. The shelf check decodes each link and checks the affiliate account and destination without visiting the store.

## Connect a dumbphone edition

The reusable [book access partial](../../web/book-access.js) is shared by the course, index and shelf. [Phone links](../../web/data/phone-links.tsv) map a reading or shelf work ID to an [edition](../../web/data/phone-works.tsv). Compare against the [pinned SMS catalog](https://github.com/Ashtray-Archer/sms-book-reader/blob/169136b01f998f86db525acd6604bf8aac7d8860/cmd/remote-reader/books.json) and [reader instructions](https://github.com/Ashtray-Archer/sms-book-reader/blob/169136b01f998f86db525acd6604bf8aac7d8860/REMOTE_READER.md). A reading-specific choice wins over a shelf match. Match editions manually, including the actual starting passage. For example, Aiken’s stage adaptation of *Uncle Tom’s Cabin* does not use the command for Stowe’s novel.

A keypad user can send `6` or `READ paine` to a configured reader. The web link opens an unaddressed draft. No phone number or service credentials ship with the site. A book without a reviewed text still shows both searches and a reader status.

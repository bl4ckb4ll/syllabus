# syllabus

**[Browse the published History reading lists](https://bl4ckb4ll.github.io/syllabus/)** · [Compare two Boston University sections](https://bl4ckb4ll.github.io/syllabus/#degree-path/compare/bu-200-s19~bu-200-f19) · [Check school coverage](https://bl4ckb4ll.github.io/syllabus/#degree-path/coverage)

[Compare liberal arts reading lists](reading-room/README.md#liberal-arts-syllabi) across 51 schools and programs. See how much of the *Iliad* Reed assigned in 2017 and 2025, or compare two Texas sections of *Frankenstein* page by page. The [course and program lists](reading-room/web/data/arts-courses.tsv) connect [8,997 reading and film records](reading-room/web/data/arts-readings.tsv) to source documents. The [course guides](reading-room/web/data/syllabi.tsv) also compare student work and program requirements.

[Regional studies](reading-room/README.md#regional-studies) covers 120 of those lists. Compare how two professors used Havel in Florida, follow a Korean story from Rutgers to Hawaiʻi or see which pages of Tayeb Salih’s novel UT Austin assigned each day. [Student work](reading-room/web/data/arts-tasks.tsv) includes paper prompts, classroom discussions and revisions.

## What would I read at a particular college?

| College | What you can read from the documented courses |
| --- | --- |
| [Florida State University](where%20would%20I%20read%20this%20and%20who%20would%20I%20read%20it%20with/Florida%20State%20University/README.md) | Ethical Theory in reading order and the Philosophy of Religion anthology, both from historical offerings with partial evidence. |
| [University of South Florida](where%20would%20I%20read%20this%20and%20who%20would%20I%20read%20it%20with/University%20of%20South%20Florida/README.md) | Continental Philosophy III, Classical Greece, and Composition I, each tied to a Fall 2026 syllabus. |

[The Reading Room](reading-room/README.md) lets readers compare course lists and open the assigned readings. Its source, editable data and text-rebuild instructions live together in this repository.

[Open courses and private study plans](reading-room/study/README.md) let a prospective student try a reading, lecture or assignment and record what they want to do next. The searchable index includes The Open University, Open Yale Courses, HarvardX and NPTEL.

[The revision-stamped course/evidence inventory](coverage/README.md) separates documented assignments, partial captures, synthetic fixtures, branch-only work, failed stages and unsearched coverage.

The repository is a bookshelf. Canonical books, papers, and other assigned readings live at the repository root.

`where would I read this and who would I read it with/` is a provenance and navigation view. Institutions, departments, courses, instructors, and terms point back to those canonical entries with symbolic links instead of duplicated files.

[History majors and their books](planning/2026-12-21-history/batch/README.md) documents degree rules at 286 of 1,199 US reporting units with positive completions and explicit assignments or schedules at 172. The wider reading collection covers 198 schools. Compare sections, browse 11 example paths and check the [national index](reading-room/web/data/history-index.tsv).

[Philosophy assignments and major requirements](reading-room/source/philosophy/README.md) connects the reviewed syllabi to reading access and separates course assignments from catalog evidence.

## First corpus: philosophy at Florida State University

The first target is the reading corpus represented by an FSU philosophy degree: the books, papers, and other texts actually assigned in FSU philosophy courses that make up a plausible complete philosophy-major path.

This is **not** a degree audit. Credit counts and course requirements are used only to define which course paths still need evidence. The object being collected is the reading.

Primary evidence should be public FSU syllabi. A catalog description can tell us that a course exists; it does not establish that a particular text was assigned.

### Current state of the FSU pass

The first two documented offerings have partial reading records:

- PHI 3670 — Ethical Theory — David McNaughton — Spring, year not stated in the indexed syllabus.
- PHI 3700 — Philosophy of Religion — David McNaughton — Fall 2006.

PHI 3670 supplies an unusually useful numbered reading schedule from George Sher's anthology. Where a second independent source using the same second edition identifies a chapter number unambiguously, the individual reading gets its own canonical root entry. Ambiguous chapter-number mappings stay unresolved rather than being guessed.

## Current clusters

- [Electronic music](where-would-i-read-this-and-who-with/electronic-music/README.md) — university courses and syllabi on electronic/electroacoustic music, analog synthesis, Buchla/ARP, computer music, women in electronic music, and related listening traditions. The cluster now also has a [Touch / Touch Radio listening archive](where-would-i-read-this-and-who-with/electronic-music/Touch%20%E2%80%93%20Touch%20Radio%20listening%20archive.md) covering field recording, acoustic ecology, site-specific sound, radio art, spatial audio, and experimental recording practice.
- [Gresham College lecture index](gresham-college/README.md) — Gresham's free public-lecture archive, organized by subject, series, speaker, and publication surface while preserving the fact that Gresham has no enrolled students, exams, qualifications, or degree curriculum.
- [Poetry](poetry/README.md) — poetry texts plus a [PennSound listening archive](poetry/PennSound%20%E2%80%93%20poetry%20audio%20archive.md) of historical author recordings, performance poetry, radio, sound poetry, multilingual recordings, and related collections.

## Family reading and independent literature

[History of education](history-of-education/) opens with [who kept the fruits of the work](history-of-education/literacy/work.md), from Louis Hughes’s account of an enslaved blacksmith to the unpaid years of Emmy Noether. It includes independent study, secondary and normal schools, Geiger’s history of higher education and source-linked questions for model training.

- [Children's literature, folklore, and moral judgment](children's-literature/README.md) — a conversation-derived bookshelf, **not** a documented institutional course: novels, picture books, literary retellings, collected folktales and explicitly labeled critical comparisons.

## Reconstructed courses

- [Earl Shorris — Clemente Course in the Humanities](clemente-course/README.md)

## Collection and replay

The acquisition work continues alongside this bookshelf: `syllabi/` holds public
metadata and bounded HTML provenance, `parsers/` holds the ingestion programs,
`course information/` holds derived output, `common crawl results pertinent to
universities/` holds index records and WARC pointers, and `crawling log/` holds
append-only stage receipts. PDFs remain at their public sources; their exact
hashes and archive pointers belong in provenance records.

Each reading claim needs its source bytes/hash, parser identity and tool pins.
ICU owns network acquisition; Grease owns shell orchestration; Ithon source must
pass its actual frontend before execution. Missing capabilities produce a failed
or blocked receipt. The older `.py` parsers are retained migration debt and do
not establish checked-Ithon acceptance. See [the parser documentation](parsers/README.md)
and [the Common Crawl replay boundary](parsers/COMMON-CRAWL-WARC.md).

# Blackball Reading Room

The Reading Room opens a work at a place a student was assigned to read. The shelf starts with one text and one listening action. The book detail page holds the rest of the editions, recordings and lecture links. The browser can run the shelf with a static server. Reading and listening positions, notes and manual completion live in the browser.

## Try a class

Choose **Try a class** to try one question before you know which course to look for. Use **Find a course** to search for *Gilgamesh* or Stacie Cassarino. Open a paper to see when it was due, the length and the sources where available. You can compare two papers or two course lists. See the [standalone edition](source/pages/README.md) for offline use and links to specific classes.

## Liberal arts syllabi

Choose **Liberal arts** or open `#syllabi`. Try **Which books of the Iliad?** Reed’s [fall 2017 schedule](https://www.reed.edu/humanities/hum110/syllabus/2017-18/fall.html) spans all 24 books in four meetings. The [fall 2025 schedule](https://www.reed.edu/humanities/hum110/syllabus/2025-26/fall.html) assigns nine books in three meetings and supplies summaries for the rest. Select **Show all readings** to put those meetings back in context.

Use **Compare with…** to hold one course while searching for another. Search for *Forefathers* to compare Mickiewicz at Michigan and Wisconsin, or *Between Shades of Gray* for two Amarillo College schedules. The shared-reading filter matches the printed author and title after normalizing case, punctuation and accents. It cannot identify translations or resolve variant names.

### Reading lists, 23 December 2026

The [599 lists](web/data/arts-courses.tsv) draw on 403 primary documents at 40 schools. The selector separates St. John’s Annapolis and Santa Fe from its college-wide program. They count as one school here. The two Rutgers campuses have distinct offerings and count separately. The lists include 590 course or seminar records and nine program lists. Some syllabi cover multiple sections. An individual course can span many dated entries.

| Area | Lists | [Reading records](web/data/arts-readings.tsv) |
| --- | ---: | ---: |
| English, composition and literature | 340 | 2,388 |
| Humanities, seminars and Great Books programs | 57 | 2,164 |
| History | 106 | 1,527 |
| Regional languages, literature and history | 96 | 2,150 |
| Total | 599 | 8,229 |

**Required or scheduled through 2026** keeps 6,523 records from 432 dated lists. It omits undated and inferred terms, lists spanning 2027, program lists, optional items and works that appear only as named materials. Some sections report an academic year only. The full index includes 1,313 required, 5,485 scheduled, 1,211 listed and 220 optional records. It contains 3,432 distinct title strings. Author spellings, translations, anthologies and titles vary.

Use **Save matching rows as TSV** to export the filtered records with their sources. **Has a dumbphone edition** selects 254 records connected to 16 texts through [reviewed author and title pairs](web/data/arts-phone.tsv). The source page, translation and starting point are shown separately. The draft command has no recipient.

This is a sample of publicly readable documents. Reed contributes 36 terms of HUM 110, starting in spring 2009. Texas A&M International contributes 170 English and History lists. There are 792 records for *The American Yawp* alone. A textbook and a dated portion of that book can each have a row. A reading line may group several companion pieces. Section counts, student exposure and full degree requirements are separate questions.

Course pages, department descriptions and program lists differ in what they establish. The course table gives the document kind, scope, original URL and SHA-256 of the research copy. For PDFs a page fragment shares the document digest. Each reading joins by course ID and includes a page, heading, table row or date. Transcriptions use selected bibliographic fields, with some spelling and punctuation normalized. The source documents remain with their publishers. This editorial index uses public HTML and PDF review with local text and table extraction. It does not confer ICU capture, checked Ithon replay or canonical shelf admission. The History and Philosophy catalogs retain their own evidence and counts.

### Regional studies

Choose **Regional studies** under **Liberal arts** or open `#syllabi/regions`. **How much Sindbad?** shows two assignments from Husain Haddawy’s translation in fall 2020 and three shorter portions for one day in spring 2023. **Required to optional** follows the same article between two Rochester syllabi. **The Polish Peasant** compares Wisconsin’s page ranges. **Lithuania: Independent Again** compares one excerpt with a series of readings in two Washington courses.

| Primary area | Lists added | Readings added | All lists | All readings |
| --- | ---: | ---: | ---: | ---: |
| Near Eastern | 23 | 507 | 28 | 695 |
| Ukrainian | 16 | 378 | 19 | 468 |
| Polish | 18 | 317 | 26 | 513 |
| Lithuanian | 10 | 179 | 13 | 191 |
| Baltic | 7 | 198 | 7 | 198 |
| East European and Slavic | 1 | 41 | 3 | 85 |
| Total | 75 | 1,620 | 96 | 2,150 |

There are 83 US lists at 21 schools and 13 lists at the University of Warsaw in Poland. Country identifies the institution. UT Austin contributes 22 lists and Florida 14. The [area table](web/data/arts-regions.tsv) assigns each list once. It includes Rice’s Commonwealth course in East European and Slavic. Filtering to **Lithuanian** gives 4 US lists at Washington and 9 in Warsaw. The wider Baltic surveys stay separate. Of 198 Warsaw readings, 178 are listed, 15 optional and 5 required. The regional date and assignment filter retains 1,583 readings on 77 lists at 19 schools.

**Compare requirements** opens [25 catalog records](web/data/arts-programs.tsv) at 15 schools. They describe 24 distinct programs and options, including six degrees or majors, four concentrations, ten minors, three certificates and one cluster. Compare Florida’s two certificate years to see how the Polish options changed. Published course or option codes match 36 regional lists. Check the year and any choice of topics. The other 60 lists have course evidence alone. Indiana Bloomington and Illinois Urbana-Champaign contribute catalog evidence only. Neither increases the school count.

For an offline copy starting on this page, run `node reading-room/source/syllabus-edition.mjs Blackball-regional-studies.html --regional` from the repository root with a fresh filename. See [source selection and offline verification](source/regional/README.md).

### Course guides

Start with [Plato’s defense of Socrates](https://classics.mit.edu/Plato/apology.html). [Lamar State College Port Arthur](https://www2.lamarpa.edu/syllabus/Summer%20Sessions%202025/Bruno%20Julian/PHIL-1301-01%20-%20Introduction%20to%20Philosophy%20Syllabus.html) includes an essay on a favorite song. [UT Dallas](https://dox.utdallas.edu/syl154101) goes on to Foucault. [Texas A&M–San Antonio](https://apps.tamusa.edu/course-information/syllabi/Spring2026/Syllabus-PHIL-1301-%28Spring-2026%29.pdf) asks students to conduct and write up a Socratic conversation. Each class has its own evidence for PHIL 1301.

**Search all** finds a teacher, place, book or assignment. **Compare two** puts any two sections side by side. The six subject comparisons cover philosophy, labor history, poetry, modern China, cultural anthropology and humanities core courses. The Grinnell course also appears in the history path as HIS 275-01, Fall 2021. It counts once here.

**Degree paths** uses the UNC Greensboro [BA rules for humanities](https://catalog.uncg.edu/arts-sciences/liberal-and-professional-studies/liberal-and-interdisciplinary-studies-ba/liberal-and-interdisciplinary-studies-ba.pdf#page=4) and [social sciences](https://catalog.uncg.edu/arts-sciences/liberal-and-professional-studies/liberal-and-interdisciplinary-studies-ba/liberal-and-interdisciplinary-studies-ba.pdf#page=16). Each minimum 30-credit concentration has ten slots. Humanities combines 6 core credits, 12 distribution, 9 in one field and a 3-credit capstone. Social sciences combines 9 core and intermediate credits, 9 across departments, 9 more within one department and a 3-credit capstone. Blackball chose examples with literature and sociology emphases. The Fall 2026 sections span class years. Check prerequisites separately. In particular, SSC 350 follows SSC 300 and 301 and requires 12 hours in residence. Only a [catalog entry](https://catalog.uncg.edu/courses/ssc/) was established for SSC 301. That gap remains visible in the path and supplies no reading or assignment.

### Course guide scope, 17 December 2026

The [41 course records](web/data/syllabi.tsv) from 21 institutions comprise 21 course syllabi or equivalent course sites, 19 UNC Greensboro public summaries and one Westmont syllabus with proposed changes. They are a selection for comparing related assignments. Terms range from 2007 to 2026. Program links sometimes describe a different catalog year. A purchase list gives evidence about materials, not assigned pages. The questions and [reading exercises](web/data/syllabus-topics.tsv) are editorial. The [degree choices](web/data/syllabus-paths.tsv) refer to the same course IDs. The existing book comparison still operates on the separately documented work lists.

The guides overlap the index at Reed HUM 110 in fall 2026 and Yale ENGL 310 in spring 2007. Do not add the two course counts. The guides are a manual review of published material. Each record gives the source, a location in it, and program evidence. The [assignment review](source/prompts/README.md) revisited all 41 guide URLs on December 25 and recorded document hashes separately. The Washington page now gives catalog information only. Its earlier interview description could not be reconfirmed. Checked Ithon extraction and canonical admission remain pending.

For a portable edition run `node reading-room/source/syllabus-edition.mjs Blackball-liberal-arts.html` from the repository root with a fresh output filename. The file includes the guide, data, typography and interactive comparisons. The contents and course records remain readable without scripts. Opening external texts and syllabi requires a connection. Run `node --test reading-room/source/check-syllabi.mjs` to check the references, search, selection and export.

## Essay prompts and problem sets

Choose **Prompts** or open `#prompts` in the full Reading Room. In **Recall or apply?**, the same Colorado philosophy section first identifies Socrates’ accuser and later has the option to test whether an objection transfers to a different ethical theory. Choose **What earns credit?** for two versions of a history grading rule.

Search 215 records across 59 course records at 34 schools. Filter by task, level, subject, document status, assessment and evidence. **Save matches** exports every matching record with its course, wording and source identity. [Examples, access, verification and the offline edition](source/prompts/README.md) describe the limits of this sample.

## History degree paths

[Open the History catalog](https://bl4ckb4ll.github.io/syllabus/) or [build this revision locally](source/pages/README.md). It includes the History catalog, comparison and coverage views. Reader accounts, notes, full texts and the optional study service stay outside this edition.

Open **History majors** to search books, authors and courses across 198 schools. Choose **Compare two courses** to see which titles two sections share and how much of each text they assign. Try the two Boston University sections of HI 200 or compare [the pages of Elsa Barkley Brown assigned at Corpus Christi](https://bl4ckb4ll.github.io/syllabus/#degree-path/compare/tamucc-mbgnd2oro~tamucc-wiqg74cn2). Open **School coverage** to filter the [national search](../planning/2026-12-21-history/batch/README.md) by state, program reporting and evidence. Select **Positive · states + DC** to see 1,199 reporting units with completions. Of these, 286 have a documented major rule and 172 have explicit assignments or schedules. At 40 units the evidence connects an assignment to a course in the major. Eleven schools have example paths. The Arkansas at Monticello example draws on ten years of syllabi to show one possible set of 11 courses. The Chattanooga example leaves a World history course and two electives open. Chicago has a collection of surveys, electives and research colloquia. The [source guide](source/history/README.md) explains the public syllabus searches, Common Crawl queries, reading tables and unresolved gaps.

The 5,880 records include repeated assignments, recommended material, bookstore adoptions and some proposals in a cancelled class. The reading index preserves course-specific portions and sources. Grinnell has a dated 32-credit sequence. Florida State and Miami use one term’s offerings across class years. Miami’s pre-1500 designation remains open. USF separates 30 major credits from six admission credits.

Each record has Archive.org and AbeBooks searches. AbeBooks links may earn an affiliate commission. 1,598 records also link to specific Archive items. Access may be restricted. Use the dumbphone filter to see the 165 course records linked to a reader edition. Check its translation and starting passage before relying on it for an assignment.

## Run and edit

For open courses, per-reader study plans, reminders and reading questions, run `node reading-room/study/serve.mjs` from the checkout root and open [Open courses](http://127.0.0.1:8000/#open). [The study service](study/README.md) documents the public course records, private files, text commands and optional model.

For a static copy of the bookshelf, serve `reading-room/web` with `python3 -m http.server 8000 --directory reading-room/web`. Open http://localhost:8000/ in a browser. Run `node reading-room/source/check-shelf.mjs` to check the tables and the digests of the reader texts. The JavaScript and CSS are the code served to the browser. Edit them directly.

- `web/app.js` reads the data, opens work and comparison pages, keeps reading state, and renders the text and audio players.
- `web/paths.js` renders the course chooser. A documented choice between sections uses a radio group. Ordinary lists let the reader select courses independently.
- `web/index.html` and `web/style.css` own the page structure and visual treatment.
- `source/prepare_texts.py` renders public-domain input into section and paragraph records. `source/verify_text_coverage.py` independently checks the selected source bodies.

## How the data reaches the interface

| File under web/data | What a row says |
| --- | --- |
| courses.tsv | One offering by instructor and term, with the source, program context and coverage stated separately. |
| course-context.tsv | Department, review status and optional requirement slot. A listed course can have unknown readings. |
| slots.tsv | The specific rule and dated evidence used to offer a choice of sections. |
| degree-paths.tsv | One dated degree example with its kind, credit total, catalog and scope. |
| degree-path-courses.tsv | One ordered course in a degree example, with the evidence for its requirement slot. |
| degree-path-readings.tsv | One named reading record in a path and course, with its assignment evidence and any existing Reading Room work ID. |
| degree-path-gaps.tsv | A specific limitation of the public reading evidence for a course or path. |
| degree-path-copies.tsv | A reviewed external text linked to an assignment record, with its edition, translation or extent identified separately. |
| assignments.tsv | An observed work in the scope stated for a course. Keep the actual chapters, pages, assigned edition and source locator. |
| supplements.tsv | An additional assigned work reachable from a parent work. Cohn's Toews introduction is outside the five-title reserve list used in the comparison. |
| works.tsv | Identity of a work across courses and editions. Use the same work ID across offerings. |
| reading-starts.tsv | A course-specific reading link chosen to start at the assigned text. The full inventory is in copies.tsv. |
| copies.tsv | A distinct provider access route with its format, edition, limits and supporting URL. A book sample, a library loan and a lecture are different actions. |
| recordings.tsv, tracks.tsv, recording-mirrors.tsv, recording-cues.tsv | A distinct narrator or production, its ordered tracks, and alternate hosts for that same recording, and checked timestamps used to open directly at assigned text. |
| source-status.tsv | What the acquisition or parser actually established, including pending and blocked stages. |

A comparison joins assignment rows by work ID. The same work can have a different assigned portion or translation in each section. For Grinnell Fall 2022, each side uses seven named schedule items, including every separately listed required book. The shared item is John Arnold’s *History: A Very Short Introduction*. Maynard assigns chapters 1–7 across several sessions. Purcell assigns chapters 4–7.

On a course with an unknown list, the comparison leaves the result indeterminate. Try the official Fall 2014 listing for HIS 100-01, *After the Great War*. A public syllabus with a similar title is from Fall 2020. The term is part of the identity, so that PDF cannot fill the Fall 2014 gap. The Grinnell evidence table gives the two sources.

## Correct an example

Blight’s schedule lists Foner’s *A Short History of Reconstruction*. The related full-length history is a different work. Keep the *Short History* work ID in the assignment and use the session pages for the chapter and page ranges. Add a new copy to that work only after opening its sample or confirming the catalog identifies the same title. A recording of Foner explaining Reconstruction belongs in the interview or lecture routes. Rerun the check and open the two details pages to confirm the reading and audio actions.

To add an offering, keep the syllabus repository’s existing acquisition convention. Original-byte capture through ICU, orchestration through Grease and checked-Ithon extraction are distinct stages. A review of an official page can supply a source locator for the interface while its capture and extraction remain pending. The root-level syllabus bookshelf and its instructor and term links remain the source of record for admitted assignments.

## Reader assets

The built-in texts are generated data in `web/text`, loaded only when opened. The provenance TSV records the exact upstream Git blob, SHA-256, catalog record and scope of the work. Obtain inputs from those pinned sources under the names listed in the table. With Python and lxml installed, run `python3 reading-room/source/rebuild_texts.py INPUT_DIRECTORY reading-room/web/text`. It runs the extractors, checks source and output, and combines their provenance records. Opening, downloading or hearing a copy is independent of the reader’s explicit completion mark.

## Philosophy

Open **Philosophy** for 4,835 assigned reading records across 68 schools, including specific chapters, dates, sources and editions where available. [Review scope, evidence and access](source/philosophy/README.md) describe all 349 documents and the independent program review for 167 schools.

Choose **Compare philosophy curricula** for 383 additional program outlines and selected rules at 123 schools from the original sample. [Compare schools offline](source/philosophy/README.md#compare-major-requirements).

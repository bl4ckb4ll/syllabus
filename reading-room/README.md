# Blackball Reading Room

The Reading Room opens a work at a place a student was assigned to read. The shelf starts with one text and one listening action. The book detail page holds the rest of the editions, recordings and lecture links. The browser can run the shelf with a static server. Reading and listening positions, notes and manual completion live in the browser.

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

Try [Hegel on having to prove yourself](https://github.com/bl4ckb4ll/blackball/blob/7d437e08ee0f311f60c7b38b7f1c100c9c957074/sources/g-w-f-hegel/philosophy-of-right/README.md). In the full Reading Room, choose **Philosophy → Read Hegel on having to prove yourself**. Open §252 and select **First sentence**. The German keeps everything. What happened to the English promise of help when something goes wrong? [Passage links and sources](source/philosophy/README.md#reading-hegel) explain how to repeat the comparison offline.

Open **Philosophy** for 4,835 assigned reading records across 68 schools, including specific chapters, dates, sources and editions where available. [Review scope, evidence and access](source/philosophy/README.md) describe all 349 documents and the independent program review for 167 schools.

Choose **Compare philosophy curricula** for 383 additional program outlines and selected rules at 123 schools from the original sample. [Compare schools offline](source/philosophy/README.md#compare-major-requirements).

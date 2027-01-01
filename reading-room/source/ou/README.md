# What would I study at The Open University?

In [A233](https://css2.open.ac.uk/outis/descs/courses/A233.htm), you start with Hardy and Wharton. After five works of realism you choose a book for a reading group. The second half moves from fairy tales to *Sir Gawain and the Green Knight*, *Stardust*, *The Dispossessed* and *The Tempest*. The module counts as a requirement in [English Literature](https://www.open.ac.uk/courses/arts/degrees/ba-english-literature-q66/) and as a choice in [English Literature and Creative Writing](https://www.open.ac.uk/courses/english/degrees/ba-english-literature-creative-writing-q86/).

Start the [Reading Room](../../study/README.md) and open [the module index](http://127.0.0.1:8000/ou.html) or go straight to [A233](http://127.0.0.1:8000/ou.html#module/A233). Search by code, qualification, author, ISBN or book title. To try an assignment, select **Sample assignments**. [MU123](http://127.0.0.1:8000/ou.html#module/MU123) and [MST124](http://127.0.0.1:8000/ou.html#module/MST124) link to a study extract, a question and tutor feedback.

## Coverage on 1 January 2027

| Records | What the public sources establish |
| --- | --- |
| [348 modules](../../web/data/ou-modules.tsv) | [Undergraduate](https://www.open.ac.uk/courses/modules/) levels 1, 2 and 3 have 57, 84 and 94 listings. [Postgraduate](https://www.open.ac.uk/postgraduate/modules/) has 113, including two zero-credit schools. Eight Access listings are outside this selection. |
| [348 assessment summaries](../../web/data/ou-assessments.tsv) | The coursework lists identify 1,189 tutor-marked and 156 interactive computer-marked assignments. There are 260 listings with a final assessment and 58 with an exam. BXR868 and BXR873 require satisfactory participation without a formal submission. |
| [71 task and choice notes](../../web/data/ou-tasks.tsv) | Selected project requirements, writing tasks, reading choices and scheme-specific deadlines. A study task can be ungraded. |
| [348 materials summaries](../../web/data/ou-materials.tsv) | The formats, books, software and tuition described by the OU. Some resources require enrolment. |
| [243 examples across 174 modules](../../web/data/ou-examples.tsv) | 199 connections to 197 distinct [OpenLearn courses](../../web/data/open-courses.tsv), plus module outlines, sample work, feedback, guidance, readiness tests and study extracts. The OU sometimes links a resource through a landing page or sign-in screen. |
| [170 reading records across 54 modules](../../web/data/ou-readings.tsv) | 100 set books, 30 options, 25 supplied texts, 14 recommendations and one additional work studied. 136 records give an ISBN. A233’s unnamed extra choice is described separately. |
| [2,036 pathway rows](../../web/data/ou-pathways.tsv) | 1,638 distinct module and qualification pairs. These include 150 current qualification listings and nine earlier awards. Routes can have multiple stages or choices. [Other modules](../../web/data/ou-other-modules.tsv) keeps 167 entries for 72 additional codes from qualification pages, including planned teaching. |

Of the 348, **338** appear in current qualification listings, including illustrative routes. **Eight** have only earlier award links here. The remaining two, SXM150 and WXM151, are ten-credit short modules. The [Scottish YASS guidance](https://university.open.ac.uk/scotland/study/school-and-educator-opportunities/choosing-yass-modules) rules out transferring those credits towards an OU degree.

## Reading the evidence

- Follow the source on each record. The OU publishes different starts under one code. For 157 assessment rows the presentation field names starts in a module description. The other 191 give the review date of the OU listing. Counts come from the coursework list. Blank count or exam fields mean the list did not specify them. A zero credit value comes from the postgraduate index.
- A name or an ISBN alone does not establish that every student must read a work. A112 and L301 include alternatives. In [A893](https://www.open.ac.uk/postgraduate/modules/a893/), each student studies four common texts and chooses one strand in each of three further blocks. The OU specifies 13 texts in total for that student. The catalogue distinguishes published options and books supplied by the university. Some set books, including those mentioned on EE806 and EEXP806, have no public title in the evidence collected.
- The reading rows are public catalogue observations with source links. They stay separate from the syllabus parser’s [original-document and replay requirements](../../../parsers/README.md). Neither the check below nor a source URL establishes an archived original or verifies that a particular cohort completed a reading. Enrolled students’ materials and full assignment papers remain with the OU.
- For a degree, read the stage and group together. A route requirement applies only on that route. The Open degree shows examples. Earlier awards are labelled. An explicit module-side option without a published stage is marked “Stage unspecified”. The qualification tables are partial and cannot certify eligibility. The nursing qualification R39 has only entries outside the two module lists, retained in the separate table.
- In the examples table, the material URL opens the item and the source URL identifies the evidence connecting it to a module. An adaptation may draw on a previous presentation. A sample question illustrates the work and is separate from the current assessment count.

## Check and build

From the repository root with Node 20 or later, run `node reading-room/source/ou/check.mjs`. The check reads the local tables, verifies the roster fingerprint, reconciles counts and references, checks ISBN digits and OpenLearn matches, and unpacks the offline build for comparison. It runs in the Reading Room shelf check as well.

Run `node reading-room/source/ou/build.mjs Open-University.html` with a fresh output name for a single-file edition. The catalogue and search work offline. Opening OU resources needs an internet connection.

For a new intake, compare both course indexes by code and title, check the new starts in the module descriptions, and revisit the qualification pages. Compare changed reading choices and editions before revising the roster fingerprint or totals. Preserve the separate OpenLearn IDs and the evidence for earlier awards.

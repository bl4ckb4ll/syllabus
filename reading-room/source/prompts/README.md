# What did the instructor ask?

[Read the passages](../../web/data/prompts.tsv) · [Look up a course](../../web/data/prompt-courses.tsv) · [Check the schedule](../../web/data/prompt-schedule.tsv) · [Document checks](../../web/data/prompt-documents.tsv) · [Original Git versions](versions.tsv)

In the [Reading Room](../../README.md#run-and-edit), choose **Prompts**. Search for an instructor, a work or a phrase. Select **Compare**, find a second passage and choose **Compare these two**. Copy the address to return to that pair in the same edition. **Save matches** exports all filtered records as TSV, including records beyond the first screen. **Check the course guides** shows the 41 starting sources. The History-only Pages site has a separate release process.

For a self-contained copy, from the repository root run `node reading-room/source/prompts/edition.mjs Blackball-assignments.html` with a new filename. Open that file in a browser. Comparison, filters and export work offline. If scripting is disabled the quotations and links are still readable. The original documents require a connection.

## Comparisons to try

| In the Reading Room | Read the two originals |
| --- | --- |
| `#prompts/co-euthyphro-quiz/co-euthyphro-transfer` | In Colorado’s Fall 2021 Ethics course, compare a [reading question](https://spot.colorado.edu/~heathwoo/1100hFA21/readingquestions.htm) and a [paper option](https://spot.colorado.edu/~heathwoo/1100hFA21/secondpaperassignment.htm). One asks for a name. The other asks whether the objection to divine command theory works against cultural relativism. |
| `#prompts/american-exam-2023/american-exam-2026` | What if an answer gets the facts right but omits the instructor’s analysis? Justin Jacobs specifies a lower grade in [2023](https://edspace.american.edu/justinjacobs/wp-content/uploads/sites/986/2023/01/HIST-251-Syllabus-S23-v2.pdf#page=2) and no credit in [2026](https://edspace.american.edu/justinjacobs/wp-content/uploads/sites/986/2026/01/HIST-251-Syllabus-S26.pdf#page=2). These are stated rules. Actual marking is unobserved. |
| `#prompts/poetry-observe/poetry-revise` | Mary Fuller discourages a thesis in the [first reports](https://ocw.mit.edu/courses/21l-004-reading-poetry-spring-2018/pages/assignments/informal-essays/). The [revision](https://ocw.mit.edu/courses/21l-004-reading-poetry-spring-2018/pages/assignments/essay-revision/) asks students to make the observations answer a question. |
| `#prompts/mit-bijection-compute/mit-bijection-prove` | [Real Analysis, exercise 6](https://ocw.mit.edu/courses/18-100a-real-analysis-fall-2020/pages/assignments-and-exams/). Compare an evaluation and an inverse calculation with the proof about all inputs. |
| `#prompts/mit-replication/mit-replication-credit` | [Econometrics, Problem Set V](https://ocw.mit.edu/courses/14-32-econometrics-spring-2007/814e678ccd97607bfac586a3c787d48b_psy07n05.pdf). Compare the duplication request on p. 2 with the instructor’s numerical tolerance examples on p. 1. |
| `#prompts/mill-quiz/mill-paper` | [Quiz 1](https://ocw.mit.edu/courses/24-04j-justice-spring-2012/7d4bd5dc2c27860b22b71ef77315bc42_MIT24_04JS12_quiz1.pdf) and [Paper 1](https://ocw.mit.edu/courses/24-04j-justice-spring-2012/a056c8c3b20dc19a4b38197c891285a9_MIT24_04JS12_paper1.pdf) both open with Mill on silencing a dissenter. The [assignment page](https://ocw.mit.edu/courses/24-04j-justice-spring-2012/pages/assignments/) explains why the quiz stops at reconstruction. |
| `#prompts/mill-paper/mill-paper-coercion` | Read the two topics on that first paper. The last sentence is identical. The claims it refers to differ. |
| `#prompts/deanza-first/deanza-final` | Compare **Assignment Aim** on the [first](https://www.deanza.edu/faculty/ramireztono/phil01/phil01.firstpaperassignment.pdf) and [final](https://www.deanza.edu/faculty/ramireztono/phil01/phil01.finalpaperassignment.pdf) papers. Neither handout dates the offering. |
| `#prompts/princeton-truth/logic-3` | The [Princeton](https://swh.princeton.edu/~hhalvors/teaching/phi201_s2006/hw3.pdf) and [MIT](https://ocw.mit.edu/courses/24-241-logic-i-fall-2009/fede2692d1733e675d381dd350263d59_MIT24_241F09_hw03.pdf) exercises both involve truth tables. Check which question gives away the conclusion and what each requires as evidence. |
| `#prompts/lowell/industry-guide` | A [paper option](https://ocw.mit.edu/courses/21h-101-american-history-to-1865-fall-2010/pages/assignments/) about Lowell’s textile mills and a [possible exam question](https://www.westshore.edu/personal/mwnagle/US2/ushistguidesonline/Exam1.htm) about American industry. Only the first has a recovered reading schedule here. |

The comparison highlights unmatched words and punctuation in the selected text. Case counts. Spacing does not. The two columns have no implied chronology. Source links retain the full context, including omitted premises, formulas, choices and grading instructions.

## Scope on December 25, 2026

The [comparison table](../../web/data/prompt-pairs.tsv) gives 22 starting pairs. Its labels and questions are Blackball’s. The 215 records include the earlier 60 plus 155 from 96 directly checked documents. Their unit is one selected question, subpart, excerpt, criterion or description. The 59 course records at 34 schools include five without confirmed terms. Several rows may refer to one assignment. An option or possible exam question does not establish what a student chose, saw on exam day or learned.

| Evidence in the browser | Records | How to read it |
| --- | ---: | --- |
| Questions and tasks | 148 | 70 whole items or subparts and 78 excerpts. Shared premises, formulas, diagrams, topic choices and other directions may be on the linked page. |
| Exam preparation | 17 | Includes pools and study directions. For instance, Yale’s Modern Poetry exam link leads to a [study sheet](https://oyc.yale.edu/english/engl-310/exam-1). |
| Grading criterion | 22 | Qualitative standards or explicit credit rules. An assignment’s percentage alone does not count. |
| Instruction | 17 | Directions about process, presentation or evidence. |
| Description only | 7 | The wording column is empty. Notes summarize what the document establishes. |
| Learning objective | 1 | The exact Lamar module objective. |
| Textbook reference | 3 | The sheet points to a numbered exercise in another work. |

Philosophy supplies 106 records, history 33, economics 27, mathematics 19, English 18, humanities 6, anthropology 4 and computational science 2. MIT OpenCourseWare alone accounts for 133. These selected public sources cannot estimate the prevalence of a teaching practice.

### From a guide to a handout

The [original guides](../../web/data/syllabi.tsv) retain their own editorial questions and exercises. The assignment review revisited all 41 URLs and selected evidence from 18 guides and their companion documents. The other 23 include 19 UNC Greensboro summaries, one annotated proposal, two guides without selected passages and the Washington catalog page. A miss means no selection here. Additional course archives extend coverage beyond those guides.

- [Lamar](https://www2.lamarpa.edu/syllabus/Summer%20Sessions%202025/Bruno%20Julian/PHIL-1301-01%20-%20Introduction%20to%20Philosophy%20Syllabus.html) gives a module objective and a song essay title. [San Antonio](https://apps.tamusa.edu/course-information/syllabi/Spring2026/Syllabus-PHIL-1301-%28Spring-2026%29.pdf) describes the conversation and publishes forum criteria. Project directions and response prompts are in Blackboard.
- [Rutgers](https://smlr.rutgers.edu/sites/default/files/Documents/LSER/syllabi/undergrad-fall25/37_575_202_03_BRUCHER.pdf) lists successive papers and restricts distribution. The role-play shares a week with a response. The required source for the paper remains unknown. [Florida](https://oral.history.ufl.edu/wp-content/uploads/sites/214/2013-Labor-History-Syllabus.pdf#page=4) names the Homestead essay and promises more instructions. Its printed discussion questions have a separate record.
- Follow [Reed’s archive](https://www.reed.edu/humanities/hum110/paper-topics/index.html) to the four Fall 2026 sheets. The selection moves from explaining the prologue of Gilgamesh to asking which historical conclusions a sculpture supports. The [Le Moyne site](https://web.lemoyne.edu/donn/class/irl201/irl201.htm) separates essay options, a four-level rubric and a previous final. The prior exam retains its own undated record.
- The [Washington page](https://history.washington.edu/courses/2024/winter/hstcmp/249/a) now displays catalog information. The older interview summary has no verified question in this collection.

### Data, attribution and reuse

Only `wording` transcribes a course source. Line wraps are joined and typography can change, including Unicode mathematical notation. Preserve printed errors and distinguish a quoted subpart from the complete exercise. `subject`, `demands` and `note` are editorial. Tags describe required operations in the surrounding assignment, sometimes beyond the quotation. They are searchable descriptions, with no difficulty ordering. Filter by evidence as well as task to exclude study guides, descriptions and instructions from a question comparison.

Join `course` to `prompt-courses.tsv` and `document` to `prompt-documents.tsv`. The direct source keeps page fragments. Instructor names identify course staff. Exact authorship may be collective or unknown. The level field classifies the course, with a linked source and note where a later catalog supplies evidence. `collection` joins by exact ID to the guide, philosophy or shelf table. A work key identifies a reviewed course reading. The 61 schedule joins connect topics or readings with deadlines and preserve the two sources. A calendar entry by itself cannot tell us when students first studied a subject.

Read the access field before reusing a passage. Course, staff, term and source URL credit the selected document. [MIT OpenCourseWare](https://ocw.mit.edu/terms/) uses [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) for covered material. Langdon Hammer’s Modern Poetry and Robert J. Shiller’s Financial Markets come from [Open Yale Courses](https://oyc.yale.edu/terms) at Yale University, consulted December 25, 2026, under [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/) where applicable. Separate rights can apply to third-party materials. For other sources this index uses brief selections or descriptions with links. Public access alone grants no general reuse license.

## Checking and extending the collection

The ledger includes 172 captured HTTP documents totaling 23,957,650 bytes, one pinned Git notebook and six URLs returning HTTP 403 on recheck. The six blocked URLs account for seven earlier records. No response hash is assigned to a blocked URL. Nine former MIT PDF routes returned 404. Following the assignment indexes to the current PDF links recovered the matching passages. The [earlier Git versions](versions.tsv) retain their original roles. A pinned index alone cannot verify a linked PDF.

Keep private bodies outside Git. The document ID is the first 20 hex characters of SHA-256 of the UTF-8 URL before its fragment. The full `sha256` identifies the body bytes. Review used the [Flexible Pipes routines](https://github.com/isomorphisms/flexible-pipes/blob/43257f85aa3233d59c63e949f6a4d6eda8a20fb2/scripts/philosophy/readings/sources.py) and direct editorial copies. To replay, put each captured body in `RAW/id`, call `capture` with downloads disabled, and save the first view from `extract` as `VIEWS/id` in UTF-8 without trimming. The first view is PDF layout or visible HTML text. The review used Python 3.12.16 and Poppler 25.03.0.

From the repository root, run `node reading-room/source/prompts/evidence.mjs RAW VIEWS` with the two directories. It checks the body and text digests and searches for the 199 nonempty transcriptions with captured bodies, on the cited PDF page where a single page is specified. The search normalizes spacing, line-break hyphenation, Unicode compatibility forms, quotation marks and selected math glyphs. It cannot establish punctuation or scope. Check the printed source separately. HTTP capture here is editorial. [ICU acquisition and checked Ithon extraction](../../../parsers/README.md) remain separate, pending stages.

Run `node --test reading-room/source/prompts/prompts.test.mjs` for the public offline checks and `node reading-room/source/check-shelf.mjs` for the reading catalog. When adding a row, check the term, staff, printed location, reuse terms, required work, assumptions and any marking rule against the source. Keep missing questions blank. Link a reading only in the same offering and distinguish scheduled work, options, previous exams and preparation.

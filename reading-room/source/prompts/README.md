# What did the instructor ask?

[Read the passages](../../web/data/prompts.tsv) · [Look up a course](../../web/data/prompt-courses.tsv) · [Check the schedule](../../web/data/prompt-schedule.tsv) · [Source versions](versions.tsv)

In the [Reading Room](../../README.md#run-and-edit), choose **Prompts**. Search for an instructor, a work or a phrase. Select **Compare**, find a second passage and choose **Compare these two**. Copy the address to return to that pair in the same edition. The History-only Pages site has a separate release process.

## Comparisons to try

| In the Reading Room | Read the two originals |
| --- | --- |
| `#prompts/mill-quiz/mill-paper` | [Quiz 1](https://ocw.mit.edu/courses/24-04j-justice-spring-2012/7d4bd5dc2c27860b22b71ef77315bc42_MIT24_04JS12_quiz1.pdf) and [Paper 1](https://ocw.mit.edu/courses/24-04j-justice-spring-2012/a056c8c3b20dc19a4b38197c891285a9_MIT24_04JS12_paper1.pdf) both open with Mill on silencing a dissenter. The [assignment page](https://ocw.mit.edu/courses/24-04j-justice-spring-2012/pages/assignments/) explains why the quiz stops at reconstruction. |
| `#prompts/mill-paper/mill-paper-coercion` | Read the two topics on that first paper. The last sentence is identical. The claims it refers to differ. |
| `#prompts/deanza-first/deanza-final` | Compare **Assignment Aim** on the [first](https://www.deanza.edu/faculty/ramireztono/phil01/phil01.firstpaperassignment.pdf) and [final](https://www.deanza.edu/faculty/ramireztono/phil01/phil01.finalpaperassignment.pdf) papers. Neither handout dates the offering. |
| `#prompts/princeton-truth/logic-3` | The [Princeton](https://swh.princeton.edu/~hhalvors/teaching/phi201_s2006/hw3.pdf) and [MIT](https://ocw.mit.edu/courses/24-241-logic-i-fall-2009/fede2692d1733e675d381dd350263d59_MIT24_241F09_hw03.pdf) exercises both involve truth tables. Check which question gives away the conclusion and what each requires as evidence. |
| `#prompts/lowell/industry-guide` | A [paper option](https://ocw.mit.edu/courses/21h-101-american-history-to-1865-fall-2010/pages/assignments/) about Lowell’s textile mills and a [possible exam question](https://www.westshore.edu/personal/mwnagle/US2/ushistguidesonline/Exam1.htm) about American industry. Only the first has a recovered reading schedule here. |

The comparison highlights unmatched words and punctuation in the selected text. Case counts. Spacing does not. The two columns have no implied chronology. Source links retain the full context, including omitted premises, formulas, choices and grading instructions.

## Scope on December 25, 2026

We reviewed 60 passages at 14 schools. The 22 course records include three without a confirmed term. The sample leans heavily on MIT OpenCourseWare, which publishes individual assignment sheets. There is no sampling frame for comparing the prevalence of particular instructions at different colleges.

- `prompts.tsv` gives each occurrence a stable ID, a course key, the kind of work, an assignment label, subject, extent, locator, wording and source. Only **wording** transcribes the original. We joined line wraps and omitted visual styling. The Williams formula retains its inline math notation. The optional work key points to a shelf work or a philosophy reading in that course.
- `item` identifies a complete numbered item or option (6). A complete item can still depend on a preceding passage. `excerpt` records part of a question (41), `instruction` a direction about the work (10), and `reference` a textbook exercise pointer (3). A row never stands for a whole problem set. A study guide lists possibilities for an exam.
- `prompt-courses.tsv` preserves a section or course identity. Instructor names identify course staff. Authorship of a particular question can be unknown. A blank term or code stays open. The collection field names the matching Reading Room catalog where one exists. The readings tables keep their original meaning and counts.
- `prompt-schedule.tsv` joins nine passages to a dated schedule or session sequence and a deadline. It records the meetings selected for comparison. It cannot tell us when anyone first read a book or how much time a student could spare.

## Checking and extending the collection

Follow the course page to the original handout. Check the numbered option and instructions around it. Preserve identical wording when it occurs at different locations, changes of term and printed mistakes. Keep a reference to another book distinct from a supplied question. Link an option to a reading only after checking the same offering. Leave titles, guesses, missing handouts and generated examples out of the wording column.

The [version table](versions.tsv) records the Git blob and SHA-256 of 12 files at pinned upstream revisions. For example, [MIT’s Logic I index](https://github.com/mitocwcontent/24.241-fall-2009/blob/3649eca6731fb772f1dc5c0e4bb77335f745c3c1/content/pages/assignments.md) separates all ten sheets from their solutions. Its hash covers the index alone. The Michigan State notebook is the assignment itself. Compare the bytes at the indicated commit with the digest before using a later copy as the same version.

This is a manual source review. The public links can change. Original HTTP body capture through ICU and checked extraction remain pending. Keep PDFs at their sources and follow the [collection rules](../../../parsers/README.md) for automated acquisition. The [versions](versions.tsv) and course pages credit the source instructors and MIT OpenCourseWare. [MIT’s terms](https://ocw.mit.edu/terms/) describe exceptions for third-party material.

From the repository root, run `node --test reading-room/source/prompts/prompts.test.mjs` and `node reading-room/source/check-shelf.mjs`. These offline tests check the tables, course joins, comparison and reader behavior. Reopen the sources separately to verify the transcriptions.

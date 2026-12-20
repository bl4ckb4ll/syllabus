# University of South Florida history

## Reproduce the two lists

The `addUSF(paths, courses, readings, gaps, copies)` export in `reading-room/source/history/usf.mjs` joins the reviewed tables under `planning/2026-11-28-history-majors` by Simple Syllabus document ID. It checks course, section and syllabus URL. Each assignment carries its source file and physical line, starting at line 2 after the header. A repeated title in another section is a separate assignment. An exact work match can share a reader while retaining the section’s edition, status and portion.

| Reviewed input | Fall 2026 Fuse examples | Additional sections |
|---|---:|---:|
| `usf/book-assignments.tsv` | 65 | 148 |
| `usf/other-departments.tsv` | 0 | 12 |
| `follow-up/usf/added-book-assignments.tsv` | 0 | 1 |
| `third-pass/usf/books.tsv` | 0 | 144 |

The [USF syllabus search](https://usf.simplesyllabus.com/api2/doc-library-search?search=AC.HTY&page=1&page_size=500) uses the department code AC.HTY. The stored sections and acquisition notes cover 67 Fall 2026 undergraduate history sections in that search, five additional Fall sections under other units, six Summer 2026 sections and 33 Spring 2027 sections. The two section tables supply titles, instructors, dates, URLs and original HTML hashes. The other-departments file includes those fields directly. The script retains the 100 sections outside the Fuse selection, including eight with no identified book. The AAM collection of 15 papers stays in the internship note. The Modern Latin America book rests on a chapter-sequence match documented in the follow-up.

## Check the transfer plan

The [2026–27 Fuse directory](https://www.usf.edu/undergrad/transfer-student-success/fuse/graduation-paths/2026-2027-gradpaths.aspx) links to the [History BA plan](https://www.usf.edu/undergrad/transfer-student-success/documents/fuse_gradpaths_26_27/history_26_27_fuse.pdf). Page 1 gives six admission credits during the A.A., then 30 major credits. USF recommends two HIS electives before transfer. Two courses in one foreign language can satisfy the language requirement. Page 2 gives a 2.0 minimum for both major and overall GPA. [Department advising](https://www.usf.edu/arts-sciences/departments/history/undergraduate/contact-us.aspx) confirms HIS 3002 and one HIS 4936. The script uses the 11 public section examples and single open slot from `follow-up/usf/fuse-2026-reading-path.tsv`. It assigns no projected section or reading to that open slot.

Rechecked 2026-12-17. The Year 3 fall row still prints a 1000-level elective. The 2026–27 [Course Inventory](https://cloud.usf.edu/academic-programs/course-inventory/) searches in `follow-up/usf/course-inventory-search.tsv` returned no matching history course. I searched the registrar’s [Summer 2026](https://www.usf.edu/registrar/documents/summer-2026-textbook-list.pdf), [Fall 2026](https://www.usf.edu/registrar/documents/fall-2026-textbook-list.pdf) and [Spring 2027](https://www.usf.edu/registrar/documents/spring-2027-textbook-list.pdf) lists for AFH1, AMH1, ASH1, EUH1, HIS1, LAH1, WOH1 and WHO1. The last spelling appears in the latest transfer PDF. None matched in the searchable text. HIS3 and AMH2 did match in each. The lists omit some sections. No inference about substitute eligibility follows from these searches.

## Match products and copies

I matched the exact section code, author and title to [Fall 2026 registrar pages 55–56](https://www.usf.edu/registrar/documents/fall-2026-textbook-list.pdf#page=55). The module records 14 registrar products, 13 print and one digital, as purchase leads. The registrar’s year and syllabus year remain separate where they differ. HIS 3930 lists a choice of formats in the registrar’s table and assigns the whole work in the syllabus. The script also extracted 28 checksum-valid ISBNs from third-pass readings. The number printed for Wells’s *Crusade for Justice* fails its check digit and stays in the note.

The direct links were checked against Gutenberg’s [Du Bois contents](https://www.gutenberg.org/cache/epub/408/pg408-images.html) and [Venture Smith title page](https://www.gutenberg.org/cache/epub/10075/pg10075-images.html), and the Library of Congress [New Orleans proceedings title page](https://tile.loc.gov/storage-services/public/gdcmassbookdig/grandcelebration00newo/grandcelebration00newo.pdf#page=3). The Du Bois link belongs to both Fall 2026 AMH 2020 sections 601 and 602.

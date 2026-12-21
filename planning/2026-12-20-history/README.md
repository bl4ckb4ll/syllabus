# What does a History major read?

20 December 2026 · Blackball Reading Room research supplement

This archive preserves the original Python research scripts for reproducing the snapshot. They remain pending migration to Ithon. Keep live retrieval caches and unreviewed redirects outside Git. The published revisit ledger omits a session identifier and a sign-in flow parameter from the Brown redirect. Its source URL, response digest and status are unchanged.

The national list covers 1,245 reporting institutions in the 50 states and DC. At 239 we have at least one course and title. At 280 the new program review found at least one specific rule. There are 109 in both groups. Thirty offerings at 21 schools have a manually checked course-number connection in this pass. Ten earlier sample degree paths fall within this geography. None of these counts certifies every reading for a degree.

## Where to continue

Open the offline reader and select **Rules but no course list**. These 171 institutions have a named requirement, distribution or credit rule and no course records here. Of these, 132 also report both English and philosophy. History-priority.tsv puts those first. History-gaps.tsv lists all 1,006 without a course record. Use the search box to find a title across schools. Select a campus and choose **Compare this school**, then select the other one.

1. Start with a specifically required methods course, research seminar or capstone. Record whether substitution is possible. Look for the full course code and a term in an instructor or department archive. Follow the earlier web and Common Crawl leads only after confirming the campus. A shared domain cannot identify a campus.
2. Verify course, term, section, title, required or optional status and pages against the actual source. Keep variants in separate rows. An available syllabus can survive the closure of the program. Never infer a book from an instructor’s interests or a catalog description.
3. Append to data/new.tsv. Check the review file for a rule, then add a connection only after reading both sources. The connection key is UNITID plus the displayed course and section code. Check every affected term before reusing it. A match to a later catalog is a lead, not proof that the older class met the same requirement.
4. To reconstruct a degree, account separately for fixed courses, eligible alternatives and open slots. Record missing syllabi and unnamed packets. Preserve differences between the same course in different terms. The Monticello example uses 11 lists spread over ten years. It illustrates a possible route.
5. Keep programs without usable public syllabi on the list. Neither a failed retrieval nor a blank search is evidence that there was no assigned reading.

## Denominators

The NCES IPEDS files are listed with official URLs, byte counts and SHA-256 checksums in ipeds-sources.tsv. The importer uses the revised 2024 member and the provisional 2025 member, covering awards from July 2023 through June 2025. AWLEVEL 5 identifies bachelor’s records. Only six-digit History codes in 54.01 are used. The separate general subjects are English Language and Literature (23.0101) and Philosophy (38.0101). This leaves out art history, history teacher education and combined programs coded solely outside 54. It also leaves out programs absent from both reports.

The union of the three sets has 1,341 UNITIDs. English has 1,263 and philosophy has 757. All three occur at 714, possibly in different years. The two annual programs-offered tables independently yield the same sets of UNITIDs per subject and year as the completions records including zeros. Counts are by federal reporting unit. Several units can share a school website, and one unit can cover multiple teaching sites.

History includes 1,193 with positive first majors, six with positive second majors only and 46 with explicit zero counts only. In data/majors.tsv the annual values use CIP code, major number and count separated by colons. A vertical bar separates entries. Blank means no qualifying row. First and second counts must not be added as unique graduates. A historical report does not establish current availability. The University of Arizona Global Campus still reported graduates after a supplement said it was closed to new entrants.

## Ledgers

| File in data | Meaning |
| --- | --- |
| majors.tsv | Three-subject union with annual records, using the most recent directory entry for the institution. |
| review.tsv | One reviewed program source or status note for 308 units. 280 have a specific rule, including historical and partial requirements, concentrations, combined programs and prerequisites explicitly identified in advising material. The remaining 28 comprise 13 plans, two transfer guides, one example, one assessment and 11 status checks. |
| new.tsv | 418 new course–work records at 86 institutions, 75 of them new to the matched collection. Source links and locators are retained. |
| connections.tsv | Reviewed course numbers and their role. The catalog and syllabus dates can differ. The list is partial and independent of the earlier sample degree paths. |
| department.tsv | 250 Eastern Michigan library entries, including repeated titles, held outside all course totals. |
| revisits.tsv | One later fetch per cited address and institution, ignoring fragments. The digest covers the response bytes. The source may have changed since review. |
| discovery.tsv | Earlier test of 308 possible History links derived from the philosophy catalog. Even a successful request is only a candidate. |
| upstream.tsv | Digests of Reading Room files used in the offline join. |

The national subset of the earlier Reading Room contributes 2,880 records at 164 schools. Two covered institutions in US territories and an earlier Mississippi Valley State example outside the federal list explain the difference from the published 167. The earlier records include optional books, proposals, cancelled sections and bookstore adoptions. Their status text is preserved.

Of the 418 additions, 321 are dated course documents and 21 are dated course listings, together reaching 60 of the 75 new schools. The other 76 entries include 46 bookstore lines, 11 undated records, one undated proposal, three sample records, two dual-enrollment records and 13 from a graduate seminar open to advanced undergraduates. The available list can be incomplete. Some titles come from indexed copies. Every record describes a use or listing. Multiple sections can use the same book.

The web checks mark HTTP responses other than 200, oversized responses and little extracted text. Links returning 200 can still lead to a login, a changed page or an error. A failed revisit does not invalidate earlier evidence, but it can prevent independent confirmation. The 12 MB limit applies to these later checks. Response bodies stay out of this package. Manual research includes additional searches and linked sources outside the URL experiment. Editorial review of these sources is not automated.

## Reproduction

Use Python 3.10 or newer with assertions enabled. SYLLABUS is the unpacked [Reading Room revision](https://github.com/bl4ckb4ll/syllabus/tree/015a30239d16cb626835d2df90528c8aa71239c3). OUT is a fresh output directory. CACHE is a local directory for the six public NCES ZIPs. The bundled frame.py is from [Flexible Pipes](https://github.com/isomorphisms/flexible-pipes/tree/c3c9034d558e7248a328e96c261ac3a014622a93/scripts/philosophy/curricula). Run the following programs from the directory containing this guide.

- `python3 build.py SYLLABUS OUT` reproduces the HTML, national TSV and both gap lists offline. It checks the pinned hashes, reconciles all 1,245 reporting units and rebuilds the course and reading joins. The materials are a standalone supplement. The published site is unchanged.
- `python3 check.py SYLLABUS CACHE` checks annual federal data, discovery addresses, scope, duplicates, current gaps, Michigan cases and course identifiers. It needs Beautiful Soup 4. Missing federal ZIPs are downloaded with curl and verified. A changed release stops the check.
- `python3 national.py CACHE NEW_TABLE.tsv` independently rebuilds data/majors.tsv. Compare the result byte for byte.
- `python3 browser_check.py OUT CHROMIUM` uses Python Playwright and a Chromium executable path to test 320, 360 and 1280 pixel widths offline. It also tests TSV export, book search and comparisons.
- `python3 department.py SAVED_EMU_HTML` prints the Eastern Michigan table from a local HTML copy of the [library guide](https://guides.emich.edu/history/coursematerials). It requires the explicit HIST assignment statement and correct subject heading.

For a new research pass, use a fresh cache and review the response changes. These functions need Beautiful Soup 4, curl and Poppler pdftotext. They are intended for the public URLs in the reviewed inputs. Keep raw copies private.

- `python3 discover.py SYLLABUS COVERAGE_TSV CACHE NEW_DISCOVERY.tsv` recreates possible program addresses from the reviewed philosophy requirements outside the three manually covered states. COVERAGE_TSV is reading-room/web/data/history-coverage.tsv inside SYLLABUS.
- `python3 revisit.py CACHE NEW_REVISITS.tsv` fetches program, course and library sources. Inspect the result before replacing the previous file. The checks in this snapshot fix historical counts. Update them deliberately only after reviewing additions.

The earlier [national History search](https://github.com/bl4ckb4ll/syllabus/tree/015a30239d16cb626835d2df90528c8aa71239c3/planning/2026-12-18-history) supplies the original Common Crawl, institutional and portal evidence. This supplement uses the saved results. It did not run a new nationwide Common Crawl query.

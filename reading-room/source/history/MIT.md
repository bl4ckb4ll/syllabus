# MIT History

The MIT import reads reviewed records under `planning/2026-11-28-history-majors`. Run `node reading-room/source/history/build.mjs` from the repository root to check both lists.

- `mit/course-path.tsv` supplies nine dated offerings and two catalog-only thesis slots. The degree chart assigns 132 MIT units to these choices. The archived catalog and course links show why this example spans multiple academic years.
- `mit/books.tsv` and `mit/book-meetings.tsv` join on `book_id`. All 498 meeting references appear under 160 books or volumes. The generator combines repeated chapters within the same meeting, retaining optional and recommended selections. The 16 parallel Chinese-language records and one bilingual collection remain distinct.
- `follow-up/mit/historical-books.tsv` supplies 54 records for four more courses. `follow-up/mit/term-evidence.tsv` supplies the Fall 2025 translation of *Three Kingdoms*. Its translation and exact chapters remain unspecified. These five sections carry no additional degree credit in this display.
- `third-pass/mit/` identifies 67 thesis citations and 16 course-paper citations. None is evidence of a common reading requirement.

All thirteen OCW reading calendars were checked at the individual source URLs, plus the Fall 2025 Literature supplement, page 12. The generator records additional edition years, translation details and selected corrections beside their intake IDs. MIT lists Spence as required secondary reading in both sessions 6 and 12 of 21H.152. The earlier optional headings cover different sources. The original 12-digit identifier for Lagerwey remains as printed. The 21H.151 entry for Watson’s *Lotus Sutra* also notes the separate Chinese text in session 11. The Fagles translation assigned in 21H.336 differs from the existing Dryden reading link, so the work ID stays empty.

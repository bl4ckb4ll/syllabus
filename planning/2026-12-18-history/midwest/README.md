# Michigan and Oberlin history evidence

Reviewed 2026-12-18. Five course lists include 69 book or source-volume records. A section can assign a few pages of a book. A dated syllabus alone cannot establish a current major requirement.

## Search and scope

- The Michigan seed was [History 261, Winter 2008](https://public.websites.umich.edu/~mlassite/syllabus261.html). Its indexed public text covers the required books at lines 91–109 and the weekly calendar through line 517. Each of the eleven named books appears on the calendar. Films and separately linked document packets are outside the book list.
- The [department](https://lsa.umich.edu/history/undergraduates/majors/major-requirements.html) links the [survey pair list](https://docs.google.com/document/d/1jHHznDu0To4hQlybhkb0cXL7yNrt9rrX/edit). It explicitly pairs 260 and 261 under The United States. The syllabus establishes the 261 readings for one term only.
- A public search for `site:open.umich.edu history syllabus readings` led to [History 373, Fall 2011](https://open.umich.edu/find/open-educational-resources/history/history-373-history-american-west). Its materials page labels fourteen items supplemental. The [separate ledger](supplements.tsv) preserves their links without inferring assignment or testing individual PDF downloads.
- The Oberlin seed was [History 109, Fall 2004](https://www2.oberlin.edu/faculty/svolk/109f04syllabusMain.htm). Searching `site:www2.oberlin.edu/faculty/svolk "Required texts" HIST syllabus` found Fall 2006, Fall 2007 and History 312 Spring 2005. The [advising guide](https://www.oberlin.edu/aarc/advising-guides-major/history) shows 100- and 300-level courses on sample schedules. Each book here appears in a dated reading assignment. Purchase suggestions, standalone documents, periodical articles and optional resources alone do not qualify.
- The Fall 2007 purchase list and opening calendar name different editions of *Colonial Latin America*. The museums seminar similarly differs on Weschler. Both versions stay visible. The 2004 documentary history and the survey with the same opening words are separate titles.

## Replay

The eight [direct sources](sources.tsv) have SHA-256 digests of response bytes after HTTP content decoding. Save copies outside the repository using the item names without extensions. Run `node midwest.mjs /path/to/copies` from this directory. The script checks the bytes, finds titles on Oberlin’s schedules, recovers all fourteen Michigan supplement links and checks the 260/261 pairing. Dates in the printout are the first matching calendar occurrence. The reviewed page ranges in readings.tsv combine repeated assignments. The parser neither infers authors nor decides between conflicting editions.

The U-M 261 server returned HTTP 403 on direct recheck, including the canonical redirect without the tilde. Its course digest covers only the eleven reviewed U-M rows of readings.tsv, in order with UTF-8 and LF after each, excluding the header. An independent reader can compare them against the indexed calendar by discussion section. That digest cannot verify the original HTML. `node midwest.mjs` checks the local tables and this digest without a cache. `node --test midwest.test.mjs` checks the separation of assignment and purchase lists.

This is direct public research with Node 24.24.0 and the indexed syllabus text. Native ICU acquisition and Ithon acceptance remain unverified.

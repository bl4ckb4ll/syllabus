# Recovering readings from the 138 unresolved leads

On December 21, 2026, a second reading of the [follow-up queue](../../2026-12-18-history/followup/queue.tsv) and a targeted Common Crawl search yielded [119 records](readings.tsv) from [29 course examples](courses.tsv) at [20 additional institutions](campuses.tsv). The 99 assigned or required records include two bookstore requirements listed in Clayton State’s schedule. Eight records are alternatives for three choices. Six are optional or recommended and six are listings without an individual assignment label. Pepperdine’s five Washington, DC listings all fall in the last group. The national assignment count excludes the two Clayton bookstore requirements as well. That leaves 97 assigned or required records at 18 schools from this group.

| Previous result | Units | Now have records | Still open |
| --- | ---: | ---: | ---: |
| Extractable text | 85 | 20 | 65 |
| No extractable text | 53 | 0 | 53 |

The [triage table](triage.tsv) starts from the 205 units in the earlier queue and removes the 67 covered in the follow-up. It keeps the original UNITIDs, including separate rows for every campus on a shared host. Its prior IDs refer to the [older receipts](../../2026-12-18-history/followup/receipts.tsv). Attempt and source IDs refer to [this pass](receipts.tsv). The [review notes](review.tsv) give a reason and next check for each of the 65 unresolved units with prior text. Of the 53 without prior text, seven had targeted checks here. The others retain their earlier outcomes. This pass did not repeat the national web searches.

## From a source to an assignment

- All 169 distinct previously readable URLs yielded text again. They cover 175 campus–URL pairs. Of these URLs, 34 returned changed bytes. All 24 earlier documents used in the new course records matched the earlier digest. A redirect supplied [Messiah’s HIST 352](https://www.messiah.edu/honors-program/_files/hist_352_syllabus___lagrand.pdf#page=2). Three additional documents came from [December archive leads](crawl.tsv).
- The [Flexible Pipes replay](https://github.com/isomorphisms/flexible-pipes/tree/02f8f5369280c6de91920bc85555a70a4b0dd73d/scripts/history) supplies CC-MAIN-2026-51 offsets, digests and selected capture checks. Join each seed ID to the URL in receipts.tsv and the capture timestamp in leads.tsv. Arizona State HST 301 and Weber State History 4510 matched the archived bytes. At Stanford the indexed Kant page led to the course directory, then to the [Winter 1999 calendar](https://web.stanford.edu/class/history34q/class/Syllabus.html). The calendar supplies the assigned readings.
- At [Texas Lutheran](https://my.tlu.edu/ICS/icsfs/HIST131-01-02GracePostHarveySyllabF17.pdf?target=d80b814e-f2c4-4e88-92df-64dedb8a80b7#page=1), HIST 131 counted toward general education and three U.S. history hours for majors. [Colorado Denver](https://clas.ucdenver.edu/nhdc/sites/default/files/attached-files/nhdc_hist_1400_cu_succeed_syllabus-final_copy_2024.pdf#page=3) identifies a Humanities Core course. Its book list calls the texts suggested, while its calendar explicitly requires particular chapters. The [school notes](schools.tsv) preserve the scope of each example. Course records alone do not establish major requirements.
- The Wayland Baptist syllabi identify its Hawaii site. The university’s directory row is in Texas. By contrast, Georgia State’s Perimeter College has a separate federal identifier. The conflicting course and term labels in that source remain unresolved. The six Ohio University rows point to one credit-by-exam guide, with no demonstrated section at any of those campuses.

## Reproduction

Use Node 24.24.0 and Poppler pdftotext 25.03.0 for the recorded parser versions. From this directory, run the checks offline.

```
node --test recovery.test.mjs
node triage.mjs check
node triage.mjs table
```

To make fresh public research copies, use a private, empty directory outside Git for CACHE. The [existing review program](../../2026-12-18-history/followup/review.mjs) requests the 189 distinct URLs in the manifest, without credentials or automatic redirects, and limits each response to 12 MiB. It extracts up to 60 PDF pages. In a proxy environment, Node also accepts `--use-env-proxy`. This is direct research intake, separate from native ICU acquisition and checked Ithon execution.

```
node triage.mjs urls > /tmp/history-20261221-urls.txt
node ../../2026-12-18-history/followup/review.mjs /tmp/history-20261221-urls.txt CACHE research > /tmp/history-20261221-refresh.tsv
node triage.mjs verify CACHE
```

The original cache verified 180 saved responses, including four HTML bodies with no extractable text. The nine responses without stored bodies cannot be reconstructed offline. A later response can differ. Inspect changed bodies before revising any source digest. No script infers an assignment from a search result. Append new reading rows without moving the earlier lines used in Reading Room IDs.

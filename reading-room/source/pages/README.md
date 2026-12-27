# Reading Room on GitHub Pages

The same `index.html` works from disk and from a project directory such as
`/syllabus/`. Open it in a browser with JavaScript enabled. No install or server
is needed to browse the downloaded file. Start with the bagel. Cut the ring into two
pieces. Where did the hole go? Open **See the paper topic** for the writing
option in Megan Wallace’s Oberlin class and the reading behind it.

**Pick another question** opens 65 short exercises. Each leads to one
documented task. Blackball wrote the exercises. A source link opens the
original instructions where available. Any first sentence you type lives in
memory in that tab. Refreshing the page or closing the tab clears it.

**Find a course** searches titles, instructors, colleges, readings and
assignments together. Try *Gilgamesh*. Compare the first paper at Reed in
2025 and 2026, then use **History** for the original reading index or the
spring and fall 2019 sections of HI 200 at Boston University. Look for Davis
and Browning in both lists. The assigned portions and editions remain separate.

## Show someone a comparison

Select **Compare** for assignments. Select **History** and **compare two courses**
to choose a History section on each side.
On a hosted copy, **Copy comparison link** copies the current URL, including
both section IDs. Reopening or reloading it restores the pair. For an offline
demo, send the HTML file. A local file address works only on its own machine.

| View | Fragment to append to the Pages URL |
| --- | --- |
| All short exercises | `#questions` |
| Search for a professor | `#browse/Stacie%20Cassarino` |
| Smith, Literary Borders | `#course/smith-borders-2023` |
| Two papers on Gilgamesh | `#pair/reed-hum-2025-one-1/reed-hum-2026-one-1` |
| American University grading criteria | `#pair/prompt-american-exam-2023/prompt-american-exam-2026` |
| Boston University, HI 200 | `#degree-path/compare/bu-200-s19~bu-200-f19` |
| Corpus Christi, HIST 1302 | `#degree-path/compare/tamucc-mbgnd2oro~tamucc-wiqg74cn2` |
| Chattanooga, methods and capstone | `#degree-path/compare/utc-2100~utc-4020` |
| Arkansas at Monticello, reading index | `#degree-path/uam-history-2023/readings` |
| Coverage and unresolved schools | `#degree-path/coverage` |

A reading record is one entry in a course list. Counts include repeat uses,
optional readings, bookstore listings and proposed readings in a cancelled
class. A school with one section does not have a reconstructed degree by
virtue of that section. The 11 sample paths have their own caveats.
The [national comparison](../../../planning/2026-12-21-history/batch/README.md) separates catalog rules, explicit assignments and placements in a major.
Reading coverage counts 191 schools in the 2024–25 IPEDS History frame and seven
with course evidence outside it. Ten schools have two collections. Their links
show each collection's own count.

## What goes online

The builder uses the existing degree-path and book-access renderers. It embeds
33 public tables covering courses, writing, History, coverage and the reader catalog, styles and two
fonts with their SIL Open Font License notices. The reviewed hashes in
[reviewed.sha256](reviewed.sha256) bind the data and fonts. A changed input
requires reviewing both its contents and the corresponding hash change.
Keep new source material and private fields out of these tables.
The output directory must be new. Its only file is `index.html`.
The content security policy allows the hashed script and style and the
embedded fonts. Loading and using the catalog makes no API call.

- The static site includes search, course comparisons, degree paths, the
  coverage directory and citation links. Searches filter locally.
- **Source** opens the institution's page. **Evidence row** opens the
  corresponding pinned repository line. Archive.org may require a login or
  restrict access. AbeBooks links are affiliate searches and may earn a
  commission. All of these destinations require an internet connection.
- **Draft SMS** prepares an unaddressed command for a reviewed edition.
  It needs a messaging app. A working reader number and a separate reader
  service are necessary to receive text. Users must add the number and send
  the message themselves. Try **Common Sense** and the dumbphone filter.
- The [optional Node service](../../study/README.md) handles reader profiles,
  study plans, reminders and questions. The full Reading Room also has
  saved notes, progress and shelf texts. The public catalog leaves those out. Never publish the checkout, the entire web folder,
  the study data directory or the full shelf export. Source PDFs, book scans,
  text bodies, unreviewed images and captures are excluded.

## Where the writing comes from

The [25-college collection](https://github.com/bl4ckb4ll/blackball/tree/4be7a58b1d8a4b25b455d8277e16b76ac42a1f3e/education/teaching/liberal-arts)
contributes 65 offerings, 582 selected reading entries, 228 assignments and
373 questions, tasks and options. Several choices can belong to one paper.
A reading listed for the week can be unrelated to a paper. The views preserve
those distinctions. The page also includes the separate assignment collection’s
215 passages. Four Reed excerpts attach to existing questions. Only documented
grading rules are shown. Missing directions or readings may reflect gaps in the collection.

Run `node reading-room/source/pages/essay-sources.mjs ../blackball` from
the repository root with an adjacent Blackball checkout containing that
revision to compare the four mirrored files byte for byte. The check reads
committed objects. The optional `--import` creates absent files only.
[First questions](../../web/data/first-questions.tsv) is editorial and has
one row per featured class. To refresh, review changed rows against the
source, update the source revision, footer and starter keys, then review the
corresponding hashes. Recheck term and task matches, especially Reed.

## Build and verify

Use Node 24.24.0, as pinned in the workflow. No package install is needed for
the build or the first four checks. In a checkout containing this change, run
each command from the repository root. Use a fresh output directory for each build.

1. `node reading-room/source/history/check.mjs` checks the projections and original evidence, ISBNs, affiliate account and nested destinations, and phone matches.
2. `node --test reading-room/source/pages/build.test.mjs` tests term and question links, unexpected private files, dirty output, changed inputs and symbolic links.
3. `node reading-room/source/pages/build.mjs preview` produces the HTML and prints its SHA-256.
4. `node reading-room/source/pages/check.mjs preview` checks the actual document, compares a second build byte for byte and renders the course and reading views for all 208 paths. It also opens every warm-up and checks the course and comparison views.
5. For browser acceptance use `node reading-room/source/pages/browser-check.mjs preview/index.html` with Playwright available to Node and its Chromium installed, or set `CHROMIUM_PATH` to a verified Chromium executable. This local check starts a temporary loopback server with only `/syllabus/` available. It also opens the file directly. It blocks unsolicited requests, checks layouts at 320, 360 and 1280 CSS pixels, exercises the selectors and clipboard in a fresh browser context and inspects link targets without sending messages.

## Publishing a reviewed update

[Open the public catalog](https://bl4ckb4ll.github.io/syllabus/) or
[compare HI 200 sections](https://bl4ckb4ll.github.io/syllabus/#degree-path/compare/bu-200-s19~bu-200-f19).

GitHub Pages serves the root of the [gh-pages branch](https://github.com/bl4ckb4ll/syllabus/tree/gh-pages).
It contains only the checked HTML and an empty `.nojekyll` marker to skip
Jekyll processing. Merging changes into the default branch does not
replace the public catalog.

1. Run the build and checks above on the reviewed source. Compare the SHA-256
   with the one printed by the **Curriculum Pages** build on that revision.
2. In a separate clean checkout of the latest `gh-pages` branch, replace
   only `index.html` with the verified file. Preserve the empty marker.
   Review the two-file tree and commit the change with its source revision
   and HTML SHA-256. Push normally with a verified publishing account.
3. Check the [Pages deployment](https://github.com/bl4ckb4ll/syllabus/actions?query=branch%3Agh-pages)
   for that exact commit. Reload a shared comparison and follow an evidence
   link. To roll back, restore the previous checked HTML in a new commit.

### Optional manual Actions deployment

The [Curriculum Pages workflow](../../../.github/workflows/curriculum-pages.yml)
runs read-only checks on pull requests. For a future switch to direct artifact
deployment, first select **GitHub Actions** as the source in
[Pages settings](https://github.com/bl4ckb4ll/syllabus/settings/pages).
Restrict the `github-pages` environment to `syllabus` and retain any required
reviewers. Then open [Curriculum Pages](https://github.com/bl4ckb4ll/syllabus/actions/workflows/curriculum-pages.yml),
choose **Run workflow** on `syllabus` and check **Publish this build to GitHub Pages**.
An unchecked run only verifies the build. After switching sources, updating
the branch alone will no longer publish the site.

GitHub documents [publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site),
[custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
and [manual runs](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).

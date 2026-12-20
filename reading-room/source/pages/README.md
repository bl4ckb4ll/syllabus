# History on GitHub Pages

The same `index.html` works from disk and from a project directory such as
`/syllabus/`. Open it in a browser with JavaScript enabled. No install or server
is needed to browse the downloaded file. The first screen links to the spring
and fall 2019 sections of HI 200 at Boston University. Look for Davis and
Browning in both lists. The assigned portions and editions remain separate.

## Show someone a comparison

Select **Compare courses**, then choose a school and section on each side.
On a hosted copy, **Copy comparison link** copies the current URL, including
both section IDs. Reopening or reloading it restores the pair. For an offline
demo, send the HTML file. A local file address works only on its own machine.

| View | Fragment to append to the Pages URL |
| --- | --- |
| Boston University, HI 200 | `#degree-path/compare/bu-200-s19~bu-200-f19` |
| Chattanooga, methods and capstone | `#degree-path/compare/utc-2100~utc-4020` |
| Arkansas at Monticello, reading index | `#degree-path/uam-history-2023/readings` |
| Coverage and unresolved schools | `#degree-path/coverage` |

A reading record is one entry in a course list. Counts include repeat uses,
optional readings, bookstore listings and proposed readings in a cancelled
class. A school with one section does not have a reconstructed degree by
virtue of that section. The 11 sample paths have their own caveats.
Coverage counts 166 schools in the 2024–25 IPEDS History frame and one with
earlier evidence outside it. Ten schools have two collections. Their links
show each collection's own count.

## What goes online

The builder uses the existing degree-path and book-access renderers. It embeds
the ten public History, coverage and reader catalog tables, styles and two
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
  browser-only notes, progress and shelf texts. Neither set of features is
  in the public catalog. Never publish the checkout, the entire web folder,
  the study data directory or the full shelf export. Source PDFs, book scans,
  text bodies, unreviewed images and captures are excluded.

## Build and verify

Use Node 24.24.0, as pinned in the workflow. No package install is needed for
the build or the first four checks. In a checkout containing this change, run
each command from the repository root. Use a fresh output directory for each build.

1. `node reading-room/source/history/check.mjs` checks the projections and original evidence, ISBNs, affiliate account and nested destinations, and phone matches.
2. `node --test reading-room/source/pages/build.test.mjs` tests unexpected private files, dirty output, changed inputs and symbolic links.
3. `node reading-room/source/pages/build.mjs preview` produces the HTML and prints its SHA-256.
4. `node reading-room/source/pages/check.mjs preview` checks the actual document, compares a second build byte for byte and renders the course and reading views for all 177 paths.
5. For browser acceptance use `node reading-room/source/pages/browser-check.mjs preview/index.html` with Playwright available to Node and its Chromium installed, or set `CHROMIUM_PATH` to a verified Chromium executable. This local check starts a temporary loopback server with only `/syllabus/` available. It also opens the file directly. It blocks unsolicited requests, checks layouts at 320, 360 and 1280 CSS pixels, exercises the selectors and clipboard in a fresh browser context and inspects link targets without sending messages.

## Enable public hosting after review

The workflow in [curriculum-pages.yml](../../../.github/workflows/curriculum-pages.yml)
runs read-only checks on pull requests. There is no deployment on push,
merge, preview build, or a manual run with **Publish** unchecked.
Only the deployment job has Pages and OIDC write permissions. It requires
a successful build and explicit manual selection of publication on
`bl4ckb4ll/syllabus` at `refs/heads/syllabus`.

1. Review the History changes and this patch together. The integration base
   is [reading/national-history at 19b1045](https://github.com/bl4ckb4ll/syllabus/tree/19b1045c8e0aa8df5f1428590a86d317c10a16c0),
   which includes [reading/history-book-access at ac370da](https://github.com/bl4ckb4ll/syllabus/tree/ac370da92e24653c5503fe8381360da7b02a10ef).
   Integrate both the collection and Pages changes into the protected default
   branch, [syllabus](https://github.com/bl4ckb4ll/syllabus/tree/syllabus),
   through normal review. Resolve any later branch drift and rerun the checks.
2. In [Pages settings](https://github.com/bl4ckb4ll/syllabus/settings/pages),
   choose **Build and deployment → Source → GitHub Actions**. No template,
   separate branch, custom domain or visibility change is needed. Under
   [Environments](https://github.com/bl4ckb4ll/syllabus/settings/environments),
   restrict `github-pages` deployments to the branch `syllabus` and retain
   any required reviewers.
3. In [Actions](https://github.com/bl4ckb4ll/syllabus/actions), open
   **Curriculum Pages → Run workflow**. Select `syllabus`. Leave **Publish
   this build to GitHub Pages** unchecked for a verification-only run.
   When public release is authorized, run again with the box checked.
   Approve the environment if required.
4. Open the URL reported by the successful deployment. With default project
   hosting it should be `https://bl4ckb4ll.github.io/syllabus/`. Verify a
   comparison in a fresh browser, reload it and open an evidence row before
   sharing. For rollback, restore a previously reviewed revision through
   the normal review process and manually deploy again. To take the site
   offline, use **Unpublish site** in Pages settings.

GitHub documents [publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site),
[custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
and [manual runs](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).

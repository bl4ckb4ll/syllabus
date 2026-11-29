# Earth: qualify one Florida State reading list

Use bl4ckb4ll/syllabus at the current main head. The reference intake
revision is `b9a2d9898ce334125070de88b9cb419934d8e7bc`, merged in
`320daed3ee5513a17e727596289a93728b70197d`. Check for existing implementation
against [the current preflight](canonical-preflight.tsv) before editing.

Use the build boundary in `.github/workflows/usf-fall-2026-live.yml` to
prepare the pinned ICU and Grease source. Its legacy assignment parser is
outside this qualification. Use the native checked-Ithon pin and source
receipt mechanism in `.github/workflows/warc-replay-ithon.yml`.
Capture the one public syllabus body through ICU launched by Grease and
record URL and final URL when observable, timestamp, size, digest, exact
tool/script pins, and stage results with the existing NDJSON schema.
The transport-only check is a lower gate. Use null for an unobserved HTTP
status. Acquire no copy of a book in this slice.

- Source: https://fsu.simplesyllabus.com/api2/doc-html/kud2omt46
- Course: Fall 2026 AMH 2010-0005, Caroline Hackett, listed as syllabus editor.
- Historical intake receipt: 55,909 bytes, SHA-256
  `ef8ed484dcd1f2928b8097553dd1f16a6b0a8f475837ed41dac12094dd35fd09`.
  A changed digest requires independent comparison of exactly the selected
  course and two documented excerpts of the syllabus. Preserve both
  observations if this proves to be a live version change.
- Expected assignments: Solomon Northup's *Twelve Years a Slave* and
  Thomas Paine's *Common Sense*, at Required Textbooks and Readings rows 10
  and 4 respectively. These listings leave pages and editions unspecified.
  Inspect the actual HTML to verify the heading and row convention.

Add a bounded checked-Ithon HTML adapter to extract the two source-backed
records on offline replay. Bind to the actual course, exact section and
term before any assignment is considered. Preserve source text and
locators. The neighboring AMH 2010-0006 public section contains the same
two titles and makes a strong negative control for section identity.
Also reject a missing or mislabeled required-readings component and a
mutated input digest. Demonstrate that two offline replays of the retained
body recreate identical records and that the successful check receipt
identifies the actual .pi source. Record before admitting either item.
Stop at the first failing stage. The Grinnell PDF adapter is separate.

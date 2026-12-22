# Which campus offered the course?

[Campus decisions](campuses.tsv) cover all 894 section candidates. Join on the full course ID. These decisions use the [query targets](../../../2026-12-18-history/portals/targets.tsv) unless the campus requires disambiguation. They identify the reporting institution. An off-site or online offering may have a different physical location.

- [Ohio State](osu.tsv) returned 40 unique matches for the Autumn 2026 term, HISTORY subject, catalog number and class number. The [university class search](https://classes.osu.edu/) distinguishes 32 at Columbus, four at Lima, two at Marion and one each at Mansfield and Newark. A course number alone would have conflated both sections of HISTORY 2002 and the two sections of HISTORY 3017. The table contains public section identifiers, pages and source digests. The registrar's class search and the [Simple Syllabus records](../receipts.tsv) answer different questions.
- Kent State's [registrar ranges](../../portals/kent-sections.tsv) identify eight separate reporting units. The [earlier review](../../portals/README.md#campus-identity) gives the guide and page. Only Kent and Stark are listed as locations in the 2026–27 History BA. A reading at another campus is valid evidence of that section but cannot be linked to this particular major by shared host.
- [Wright State](https://www.wright.edu/enrollment-services/registration/how-to-read-class-listings) distinguishes Lake Campus by section numbers prefixed W. All 11 listings have two-digit numeric sections. Texas A&M's term names specify College Station.
- The [UT Austin HIS 392 listing](https://utexas.simplesyllabus.com/api2/doc-html/3sy2cnx36) describes a graduate seminar at text line 23. Its school is known. The dash excludes this section from undergraduate publication.

[Possible course placements](matches.tsv) cover 416 candidates, including 74 cases where only a core or other non-major use was established. The [public placements](../matches.tsv) select sections admitted to the reading collection. The [major table](../../requirements/majors.tsv) supplies the source and catalog date. Choices include conditional options. For example, the 2015–16 Georgia Gwinnett concentration required the US sequence if it had not been used for Area E. Neither the route nor its year can be inferred for a student in a fall 2026 section. Texas Southern's HIST 131 and 132 are major courses, separately numbered from the first-year HIST 1301 and 1302. At Texas A&M–Corpus Christi the lower-division US courses are core work outside major hours. The public history internship belongs to one route.

[Additional source checks](rechecks.tsv) give the hashes for 14 official program documents and the Wright State guide. Florida Atlantic's dynamic response differed from the earlier digest. We inspected the named AMH options under Basic Courses and United States History. The earlier major record retains the reviewed version.

## Rebuild

From this directory, using Python 3.12, compare the rebuilt tables in a fresh output directory. Set CHECKOUT to the Syllabus checkout root and OUTPUT to a new directory.

```
python3 placements.py "$CHECKOUT" --output "$OUTPUT"
cmp campuses.tsv "$OUTPUT/campuses.tsv"
cmp matches.tsv "$OUTPUT/matches.tsv"
```

To check the Ohio State join independently, retrieve the four distinct URLs in osu.tsv as ohio1.json through ohio4.json according to the page column, retaining the public responses in a private cache outside the checkout. Run the command below with CACHE pointing at that directory.

```
python3 placements.py "$CHECKOUT" --cache "$CACHE" --output "$OUTPUT"
cmp osu.tsv "$OUTPUT/osu.tsv"
```

A later response may contain different metadata, ordering or course offerings. Compare the decision for each class before revising anything. The script requires all 40 classes and rejects duplicate, absent and out-of-term matches. Preserve the existing snapshot if an institution no longer serves that term.

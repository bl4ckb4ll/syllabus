# Public History sections

The [earlier reconciliation](../portals/reconciliation.tsv) left 894 public sections. We downloaded all 894 after rechecking the [public index](INTAKE.md). The [decision ledger](decisions.tsv) lists every section, including those still under review.

The first release adds 866 readings in 477 sections across 19 institutions, including 674 required, 103 listed, 86 optional and three recommended. We held one graduate seminar and queued 416 other sections for inspection of schedules and prose. One general heading can cover different kinds of reading. Georgia Gwinnett instructors explicitly recommended The American Promise in three sections under a required heading. A Texas A&M–Corpus Christi manual has conflicting labels. Its status remains listed.

[Courses](courses.tsv) preserve source URLs, body hashes, terms and section codes. [Readings](readings.tsv) record selected items with individual locators. [Campus decisions](identity/campuses.tsv) distinguish the search target from the section location. [Possible course roles](identity/matches.tsv) are separate from [placements for sections with readings](matches.tsv). Identifying a role requires a source and a catalog rule. General education is excluded from the linked count. The [FIU dual enrollment records](scope.tsv) remain distinct from on-campus evidence. Only campus-specific evidence transfers between records.

Run these commands from the repository root using the [private cache instructions](INTAKE.md). The first two commands are offline.

```
node --test planning/2026-12-21-history/batch/*.test.mjs planning/2026-12-21-history/batch/editions/*.test.mjs
node reading-room/source/check-shelf.mjs
node planning/2026-12-21-history/batch/extract.mjs "$CACHE" items
node planning/2026-12-21-history/batch/verify-locations.mjs "$CACHE"
```

A replay establishes source identity and the existence of each locator. Instructors can list a book without assigning it. Keep the section's status, any alternatives and the specific portion when reviewing a candidate.

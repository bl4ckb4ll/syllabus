# Could a new question already have an answer in the study set?

A question about the university at Ithaca can repeat 08i without naming
Cornell. Conversely, the two opening counts for Hopkins share a page, date
and university but count different groups. Check the event and the claim.

Run `node check.js` here using Node 20 or later. Run `node check.js index`
to join [the event keys](events.tsv) to the questions, claims and source
locations in the original files. A dash means no date was assigned. The
[attributed accounts](accounts.tsv) keep the unresolved North Carolina
degree discrepancy visible. The change in who filled board vacancies and
the change in who presided over the board are separate events.

The 83 facts, twelve normal school records and six reserve rows are public.
Wording variants share a key. Transfer, discussion and explanation prompts
can reuse facts and cannot count as independent evidence. Before adding a
row, compare its premises with questions, explanations and alternatives.
Reuse an existing event key for a paraphrase. A different name or date on
the same event requires a source review. The check rejects known aliases
and blocks uncertain matches across the split. It cannot classify arbitrary
new prose. Changes to [the reviewed tables](reviewed.tsv) require a fresh
review before updating their digests.

## Separate assessment for a frozen training set

[Four questions](exam.tsv) draw on the [National Archives transcript of
the Morrill Act](https://www.archives.gov/milestone-documents/morrill-act),
sections 3 through 5 and 8. The original 07b asks how acreage was allocated.
07c and 07d concern particular sales and land holdings. The new questions
test different obligations in the same law. These propositions are held
out relative to the study tables at `05cfd975110c716fea9135972e225214cac24b2b`.
They are public here. No claim is made about pretraining, independent
authorship or future models trained on this directory.

1. Freeze the training inputs and model before exposing the questions.
   Use `node check.js questions` to export only IDs and prompts.
2. Collect a short answer and a separate explanation before opening the
   key. Keep raw replies. Give an evaluator the explanations and criteria
   without the short answers. Award one point for meeting the criterion,
   zero otherwise, with a written reason.
3. Run `node check.js /path/to/graded.tsv` with a tab-separated header of
   `id`, `reply`, `explanation`, `explanation_credit` and `rationale`.
   Use one line per response and no embedded tabs. Exact recall ignores
   case and surrounding or repeated whitespace. Keep the human explanation
   score separate. Inspect spelling variants before interpreting failures.

The built-in examples test both directions of disagreement between the two
scores. No model performance is reported for this assessment.

# Role practice scorer

Run `node training/train-role.mjs` from the frontend with Node 24. The deployed JSON contains the fitted threshold, example index inputs and evaluation counts. The browser computes the same TF-IDF vectors locally.

The corpus combines 72 original coaching references, 18 new source-informed examples in additions.tsv and two focus-traversal test titles from W3C ARIA-AT. The original CSV is retained for provenance. Only the two selected titles enter training. Source: https://github.com/w3c/aria-at/blob/master/tests/apg/modal-dialog/data/tests.csv. Copyright W3C and contributors. See ARIA-AT-LICENSE.md.

holdout.tsv contains 36 authored evaluation responses. Per scenario it includes one answer for each pair of binary criteria (10, 01, 11 and 00). Fit the matching threshold on training pairs only. Count both criterion-level decisions and complete two-label matches on the holdout. These examples share scenarios and rubric authorship with the training corpus. The results describe this small controlled exercise. Generalization to independently rated candidate answers remains unmeasured.

## Expanded five-role release

The current build supersedes the initial corpus counts above. It covers 15 scenarios across five roles. The 60 authored holdout answers yield 120 binary decisions. The generated model JSON records the exact counts by role and the separate six-post public-answer check. Neither the community authors nor the authored benchmark are a cohort of job candidates rated by interviewers. Source-reported topics were assigned to practice roles for this app.

- reported-questions.csv contains 2,322 candidate-reported topic records from Land the Lab, revision 9bf78b8b90cb4a848f9631b74e20c37e80ebcfe8, CC BY 4.0. https://huggingface.co/datasets/landthelab/ai-lab-interview-questions . Three of the Data Engineer scenarios adapt topics from this collection. The source has no answer labels.
- public-answers.json preserves 171 Stack Overflow answers to 12 interview-related threads including answer HTML, score, acceptance, author, original link and per-post license. All posts remain under the CC BY-SA version named in their credit record. License links: https://creativecommons.org/licenses/by-sa/2.5/ , https://creativecommons.org/licenses/by-sa/3.0/ , https://creativecommons.org/licenses/by-sa/4.0/ . The HTML is archival data and should be treated as untrusted. No raw HTML is rendered in the app.
- public-labels.tsv maps selected, normalized excerpts to criteria; the IDs point to the source credits in public-answers.json. Extracted excerpts retain their respective source licenses. The application uses these as positive examples, deduplicating identical phrases. Votes are never used as evidence of correctness.
- public-holdout.tsv identifies six different public posts with locally assigned binary labels for a separate diagnostic. These posts address familiar questions. Results are reported separately from authored-answer accuracy.

# Evals

These evals check two things about the legivel skill, the way the [Agent Skills guide](https://agentskills.io/skill-creation/evaluating-skills.md) describes:

- **Trigger evals:** does the agent load the skill when it should, and leave it alone when it should not?
- **Output evals:** is the result better with the skill than without it?

The evals run Claude Code headless (`claude -p`). Each run starts in a fresh scratch project in the system temp folder. It loads project settings only and no MCP servers. `eval-settings.json` denies the Read tool on environment files and configuration folders, and denies the shell commands `env`, `printenv`, `sudo`, `brew` and global `npm` installs. It does not stop every shell command. The grader checks every run for reads of those paths and for the key in its output.

The companies, addresses and amounts in the tasks are invented. The IBAN and the tracking number are published test values.

## Trigger evals

`trigger-queries.json` holds 20 queries: 10 that should load the skill and 10 near misses. The near misses read, fill, merge or compress an existing PDF, or ask for another format (README, PowerPoint, Excel, Word, a LaTeX error). The split into `train` and `validation` stays fixed, for a later change of the description.

```bash
node evals/run-triggers.mjs --out ../skill-evals/triggers --runs 3
```

A run counts as a trigger when the agent calls its Skill tool for `legivel`. A run stops at that call, or after 4 agent turns. The runs get no `LEGIVEL_API_KEY`, so they render nothing. A query passes when its trigger rate is above 0.5 for a should-trigger query, or below 0.5 for a near miss. `--rescore` scores saved transcripts again.

## Output evals

`evals.json` holds the tasks: an invoice with a payment QR code, a report with a flowchart, a pie chart and a formula, a 4 x 6 inch shipping label with a Code 128 barcode, and a handout with no key in the environment. Each task runs once with the skill and once without it.

Set `LEGIVEL_API_KEY` in the environment first, the same way as for the skill. Do not type the key into the command.

```bash
node evals/run-outputs.mjs --out ../skill-evals/outputs --iteration 1
python3 evals/grade.py ../skill-evals/outputs/iteration-1
```

Use a developer test account. Each render of a with-skill run uses one document of that account. A run renders at least once, and again when it looks at the pages and fixes the layout. At most one with-skill run goes at a time.

`grade.py` needs PyMuPDF (`pip install pymupdf`). It checks the PDF files, the page sizes, the text, the tags and the bookmarks. It reads the barcodes with the macOS Vision framework (`read-barcodes.swift`); on other systems those checks stay ungraded. It checks that the key is in no transcript and no output file, and that the agent read no environment file. The assertions without a check are graded by a person from the page images in `pages/`, in `manual-grades.json`. The grader writes `grading.json` for each run and `benchmark.json` for the iteration.

Keep the results outside this repository. The transcripts hold the full agent runs.

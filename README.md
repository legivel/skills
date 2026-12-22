# legivel skill for AI agents

legivel turns a Markdown document into a typeset PDF that people read with ease. This skill teaches an AI agent to write the Markdown for legivel and to make the PDF.

legivel generates the PDF in memory and never stores your Markdown or your PDFs.

## What the skill covers

- Reports, invoices, letters, tickets, labels, papers and manuals.
- A table of contents with page numbers, and tables that repeat their header row on every page.
- 33 kinds of diagram and chart, written in Mermaid.
- Math in LaTeX notation.
- 21 barcode types, QR codes included.
- Page size, margins, headers, footers and page numbers.
- Hyphenation in 69 languages.
- Accessible, tagged PDFs by default. A PDF claims PDF/UA-2 when the document meets it.
- Archival PDFs (PDF/A-4) when you ask for them.
- Seals with your own certificate, on paid plans.
- Templates filled with JSON or CSV data.

## How the agent makes the PDF

The agent takes the first path that works:

1. **The legivel MCP tools**, when they are connected to the agent. The setup for each client is at https://legivel.com/docs/mcp?ref=skill.
2. **The REST API**, with an API key in the environment variable `LEGIVEL_API_KEY`.
3. **No key.** The agent writes a Markdown file. You drop it on https://legivel.com/convert?ref=skill. That is free and needs no sign-up for a file up to 256 KB and 20 pages. The PDF has a watermark.

A free account makes 100 documents a month without a watermark, and it needs no card. Sign up at https://legivel.com/signup?ref=skill, create an API key at https://legivel.com/account/api-keys?ref=skill, and set it as `LEGIVEL_API_KEY` in your environment.

The skill never asks for your key. It never prints the key and never writes it to a file.

## Install

The skill is the folder `skills/legivel`. It follows the [Agent Skills specification](https://agentskills.io/specification).

**Claude Code**

```bash
claude plugin marketplace add legivel/skills
claude plugin install legivel@legivel
```

**GitHub Copilot, Cursor and Codex**

These commands need the [GitHub CLI](https://cli.github.com), version 2.90 or later. They install the skill in the current project. Add `--scope user` to install it for every project. GitHub marks its `gh skill` commands as a preview, so they can change.

GitHub Copilot:

```bash
gh skill install legivel/skills legivel --agent github-copilot
```

Cursor:

```bash
gh skill install legivel/skills legivel --agent cursor
```

Codex:

```bash
gh skill install legivel/skills legivel --agent codex
```

**Gemini CLI**

```bash
gemini skills install https://github.com/legivel/skills --path skills/legivel
```

**Another agent**

```bash
gh skill install legivel/skills legivel --agent <name>
```

This command needs the GitHub CLI too. Replace `<name>` with the name of your agent: `gh skill install --help` lists the names. Add `--scope user` to install the skill for every project.

## What is in this repository

| Path | What it is |
| --- | --- |
| `skills/legivel/SKILL.md` | The skill. |
| `skills/legivel/references/` | The details that the agent reads when it needs them. |
| `skills/legivel/assets/examples/` | Five example documents: a report, an invoice with a payment QR code, a letter, a ticket and a label. |
| `skills/legivel/scripts/render.py` | Renders a Markdown file through the REST API. Python 3, standard library only. |
| `scripts/check-live.mjs` | Checks the skill against the live API. Run `node scripts/check-live.mjs`. It sends no key. |
| `plugin.json`, `.claude-plugin/` | The install files for the agents. |
| `evals/` | Trigger and output evals against a run without the skill. See `evals/README.md`. |

## Help

Write to support@legivel.com. The docs are at https://legivel.com/docs?ref=skill.

## License

The files in this repository are under the MIT License. legivel itself is a hosted service. It is not open source.

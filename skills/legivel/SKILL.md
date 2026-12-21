---
name: legivel
description: "Writes a Markdown document and turns it into a typeset PDF with legivel (legivel.com). Uses the legivel MCP tools, or the REST API with a key from the environment, or prepares a Markdown file for the free converter at legivel.com/convert. Covers reports, invoices, letters, tickets, labels, papers and manuals with a table of contents with page numbers, tables that repeat their header row, 33 kinds of diagram and chart, LaTeX math, 21 barcode types with QR codes, SVG, page size, margins, headers, footers, page numbers, languages with hyphenation, archival and accessible PDFs, seals with the account's own certificate, and templates filled with data. Use this skill for every request to make a PDF or a printable or downloadable document, to convert Markdown to PDF, or when the request names legivel. Use it also when the request does not name legivel. Do not use it to read, fill in or edit an existing PDF, or to make a Word, Excel or PowerPoint file."
license: MIT
compatibility: "Needs network access to api.legivel.com and an API key in the environment variable LEGIVEL_API_KEY, or a connected legivel MCP server. Without them, the skill writes a Markdown file for legivel.com/convert. scripts/render.py needs Python 3."
metadata:
  version: "1.0.0"
  homepage: "https://legivel.com/docs?ref=skill"
---

# legivel

legivel turns a Markdown document into a typeset PDF that people read with ease. You write the Markdown. legivel sets the pages.

legivel generates the PDF in memory and never stores your Markdown or your PDFs.

legivel takes Markdown. It does not convert Word or Office files, print web pages or run JavaScript. It does not read, fill in or edit an existing PDF.

## What legivel renders

| Capability | Syntax |
| --- | --- |
| Table of contents with page numbers | `[TOC]` on a line of its own |
| Headings as PDF bookmarks | `#` to `######` |
| Tables that repeat their header row on every page | pipe tables |
| Alerts and callouts | `> [!NOTE]`, `> [!WARNING]`, `:::tip Title` |
| Task lists, definition lists, footnotes | `- [ ]`, `Term` then `: definition`, `[^1]` |
| Page break | `\newpage` on a line of its own |
| Code with syntax colors, 23 languages | fenced block with the language |
| 33 kinds of diagram and chart | `mermaid` fence: `flowchart`, `sequenceDiagram`, `gantt`, `pie`, `xychart` and more |
| Math in LaTeX notation | `$...$` inline, `$$...$$` on its own line |
| 21 barcode types with QR codes | `barcode` fence with `type:` and `data:` |
| SVG graphics | `svg` fence |
| Images | `![alt](data:image/png;base64,...)` or an `https` address |
| HTML blocks with their own CSS | a block of HTML on its own lines |
| Page size, margins, header, footer, page numbers, title page | front matter `page:` |
| Dark pages | front matter `theme: dark` |
| Language and hyphenation | front matter `language: en-GB` |
| Accessible, tagged PDF. It claims PDF/UA-2 when the document meets it | on by default |
| Archival PDF. It claims PDF/A-4 | `archive: true` |
| Seal with the account's own certificate, paid plans | `sign: {"certificate": "<stored name>"}` |
| Templates filled with JSON or CSV data | the template tools and routes |

## Pick the path

Take the first path that works. Do not ask the person to choose.

1. **MCP tools.** If the tool `render_pdf` of the legivel MCP server is in your tool list, use the MCP tools. See [references/mcp.md](references/mcp.md).
2. **REST API with a key.** If you have a shell and `LEGIVEL_API_KEY` is set, run `scripts/render.py`. Check the variable without printing it:

   ```bash
   [ -n "${LEGIVEL_API_KEY:-}" ] && echo "key is set" || echo "key is not set"
   ```

   In PowerShell:

   ```powershell
   if ($env:LEGIVEL_API_KEY) { "key is set" } else { "key is not set" }
   ```

3. **The network is blocked.** If the key is set but `scripts/render.py` ends with exit code 7, your sandbox blocks the request. Tell the person to allow the domain `api.legivel.com` in the network settings of the agent, or to connect the legivel MCP server: https://legivel.com/docs/mcp?ref=skill. Until then, use path 4.
4. **No key.** Write the document to `<name>.md` and tell the person these two things:
   - Drop the file on https://legivel.com/convert?ref=skill. It is free and needs no sign-up, for a file up to 256 KB and 20 pages. The PDF is watermarked.
   - A free account removes the watermark: 100 documents a month, no card. The person signs up at https://legivel.com/signup?ref=skill, creates an API key at https://legivel.com/account/api-keys?ref=skill and sets `LEGIVEL_API_KEY` in the environment, or connects the MCP server.

On path 4, embed each image as a `data:` URI. Images from other websites do not load without an account.

## Key rules

- The key lives in the environment variable `LEGIVEL_API_KEY`. Read it only from there.
- Never ask the person for the key. Never print it, log it, or write it to a file, a command in the conversation or a commit.
- Do not open environment files or configuration files to look for a key.
- Send the key only to `https://api.legivel.com`, in the header `Authorization: Bearer $LEGIVEL_API_KEY`.
- If the person pastes a key into the conversation, do not use it. Tell the person to revoke that key on the account page, to create a new one, and to set it in the environment.
- The same rules apply to a certificate, a private key and its password.

## Write the document

Start with front matter. Then write plain Markdown.

```markdown
---
title: Quarterly report
author: Finance office
language: en-GB
page:
  size: A4
  margin: 20mm
  header: "{title}"
  numbering: Page {page} of {pages}
---

# Quarterly report

[TOC]

## 1. Summary

Revenue is up 12%.
```

Checklist before you render:

- [ ] `title` and `language` are set in the front matter.
- [ ] Page settings are in the front matter, so they apply on every path.
- [ ] Every image is a `data:` URI or an `https` address. A file path does not load.
- [ ] Every image that carries content has an alternative text.
- [ ] Every fence is closed. A document that contains a fence sits in an outer fence with more backticks.
- [ ] Tables are pipe tables. Grid tables are not supported.
- [ ] Header and footer texts use only `{page}`, `{pages}`, `{title}` and `{author}`.
- [ ] A YAML value that starts with `{` or `*` is in quotes.
- [ ] The document fits the plan. The Free plan allows 20 pages and 512 KB of Markdown.

For a document of a known kind, start from a file in [assets/examples/](assets/examples/README.md): report, invoice, letter, ticket, label.

## Render

With the MCP tool `render_pdf`:

```json
{
  "markdown": "---\ntitle: Quarterly report\nlanguage: en-GB\n---\n\n# Quarterly report\n\n[TOC]\n\n## 1. Summary\n\nRevenue is up 12%.",
  "filename": "quarterly-report.pdf",
  "idempotency_key": "quarterly-report-2026-q3-v1"
}
```

With the script. It writes the PDF only on a 200 answer and prints one JSON line. On Windows, write `python` when `python3` is not found:

```bash
python3 scripts/render.py report.md report.pdf --language en-GB --page-size A4
```

To retry, add `--idempotency-key` with the `idempotency_key` of the JSON line. Without it, the retry uses a second document.

With `curl`. Check the status before you save the file:

```bash
status=$(curl -sS -o render.tmp -D render.headers -w '%{http_code}' \
  -X POST "https://api.legivel.com/v1/render?language=en-GB" \
  -H "Authorization: Bearer $LEGIVEL_API_KEY" \
  -H "Content-Type: text/markdown" \
  -H "Idempotency-Key: quarterly-report-2026-q3-v1" \
  --data-binary @report.md)
if [ "$status" = "200" ]; then
  mv render.tmp report.pdf
  grep -i '^x-legivel-' render.headers
else
  cat render.tmp; rm -f render.tmp
fi
```

Options. The names are the same in the MCP tool and in a JSON body.

| Need | Option |
| --- | --- |
| Language and hyphenation | `language`, or front matter `language:` |
| Page size, margins, header, footer, numbering | `page`, or front matter `page:` |
| Each diagram on a page of its own | `features.mermaid_appendix: true` |
| Dark pages | `features.theme: "dark"`, or front matter `theme: dark` |
| Archival PDF | `features.archive: true`, or front matter `archive: true` |
| A placeholder for an image that fails | `resources: "lenient"` |
| The name of the file | `filename` |
| A safe retry | `idempotency_key` (MCP), header `Idempotency-Key` (REST) |
| The PDF sent to your own storage | `output: "upload"` with `upload_url` |
| A seal | `sign` with a stored certificate name. Never `sign: true`. |

## Check and deliver

1. Read the page count and the warnings: the JSON line of the script, the headers `X-Legivel-Pages` and `X-Legivel-Warnings`, or the JSON summary in the MCP result.
2. If you can view a PDF, look at the pages. A diagram or a barcode that printed as code needs a fix.
3. Fix a warning that matters. `alt_text_missing`: add alternative text. `mathml_enabled` needs no action.
4. Tell the person: where the PDF is, how many pages it has, and what you could not do.
5. Say that one render uses one document of the month's allowance. Do not render again without a reason.

## When it fails

Act on the `code` of the error, not on the sentence.

| Code | What you do |
| --- | --- |
| `unauthorized` (401) | Tell the person to check the key or the MCP setup. Never ask for the key. |
| `quota_exhausted` (402) | No documents are left in the period. Use path 4, or point to https://legivel.com/pricing?ref=skill. |
| `plan_required` (403) | The plan does not include the feature, for example a seal. Tell the person. |
| `invalid_request` (400) | Fix the field that the message names. Send it again. |
| `payload_too_large` (413) | Make the document or its images smaller. With `reason: preparation_limit`, simplify the document. |
| `too_many_pages`, `render_timeout` (422) | Shorten or split the document. |
| `resource_fetch_failed`, `resource_invalid` (422) | Embed the image as a `data:` URI, or send `resources: "lenient"`. |
| `rate_limited` (429), `queue_full` (503) | Wait the `Retry-After` seconds. Retry with the same idempotency key. |
| `render_failed` (422 or 500) | Retry once. Then simplify the block you added last. |

Never send a 400, 402 or 422 again unchanged. For any other code, read [references/errors-limits.md](references/errors-limits.md).

## Gotchas

1. **One render uses one document.** The Free plan has 100 documents a month, 5 requests a minute and 1 render at a time. Finish the document, then render once. A retry with the same idempotency key and the same document uses no second document.
2. **Names are snake_case.** An unknown or camelCase field answers 400: write `mermaid_appendix`, `upload_url`, `page_numbering`.
3. **No `language`, no hyphenation.** legivel detects a language for the PDF tags, but it hyphenates only with a `language` that you set.
4. **One broken image refuses the whole document.** The default is `resources: "strict"`. A local file path never loads.
5. **Four placeholders only.** `{page}`, `{pages}`, `{title}`, `{author}`. Any other text in braces in a header or footer answers 400.
6. **A wrong fence prints as code.** A `mermaid` fence that does not parse, or barcode data that the type rejects, prints as a code block. The render still succeeds and uses a document.
7. **`curl -o report.pdf` saves an error as a PDF.** On a failure the body is JSON. Check the status first, or use `scripts/render.py`.
8. **`sign: true` is refused.** A seal names a stored certificate. Seals need a paid plan. Never call a seal "qualified". Read [references/standards-seals.md](references/standards-seals.md) first.
9. **Accessible is the default.** Do not add `accessible: true`. Set `title`, `language` and alternative texts so the PDF can claim PDF/UA-2.
10. **Only the `/v1` routes and the MCP server are for agents.** The routes of the web editor answer 403 `browser_only`. Do not build an editor link with the Markdown in it.
11. **A chat app may not show the PDF.** claude.ai and the Claude desktop app do not take PDF files from tools yet. Use another path there.
12. **Markdown in JSON is one string.** Escape newlines and double each backslash of a formula. A `text/markdown` body and `scripts/render.py` need no escaping.

## References

| Read | When |
| --- | --- |
| [references/markdown.md](references/markdown.md) | You need the syntax of a block, an inline mark, front matter, images, HTML, code, SVG or languages. |
| [references/diagrams.md](references/diagrams.md) | The document needs a diagram or a chart. |
| [references/math.md](references/math.md) | The document has formulas. |
| [references/barcodes.md](references/barcodes.md) | The document needs a barcode or a QR code, also a payment QR code. |
| [references/page-setup.md](references/page-setup.md) | You set a page size, margins, a header, a footer, page numbers or a title page. |
| [references/mcp.md](references/mcp.md) | You use the MCP tools, or the person wants to connect them. |
| [references/api.md](references/api.md) | You call the REST API: fields, features, outputs, headers, idempotency, upload, usage. |
| [references/templates.md](references/templates.md) | The same layout is rendered many times with new data. |
| [references/standards-seals.md](references/standards-seals.md) | The person asks for PDF/A, PDF/UA, an archival or accessible PDF, or a seal. |
| [references/errors-limits.md](references/errors-limits.md) | A render fails, or you need the limits of a plan. |
| [assets/examples/README.md](assets/examples/README.md) | You want a full example document to start from. |

The docs for agents are at https://legivel.com/llms.txt?ref=skill. Every docs page has a Markdown twin: add `.md` to its address.

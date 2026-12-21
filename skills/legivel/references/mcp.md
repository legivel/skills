# MCP server

Read this file when the legivel MCP tools are connected, or when the person wants to connect them.

Source: [MCP server](https://legivel.com/docs/mcp.md?ref=skill). For the setup of each client, send the person to https://legivel.com/docs/mcp?ref=skill. The live tool list is the answer to `tools/list` at `https://api.legivel.com/mcp`.

## Contents

- [The server](#the-server)
- [The ten tools](#the-ten-tools)
- [render_pdf](#render_pdf)
- [get_usage](#get_usage)
- [Template tools](#template-tools)
- [Errors](#errors)

## The server

- Address: `https://api.legivel.com/mcp`. Transport: Streamable HTTP, POST only, one JSON answer for each request.
- Protocol version `2025-11-25`, `2025-06-18` or `2025-03-26`, as the client asks.
- `initialize` and `tools/list` answer without a credential. A tool call needs one.
- Sign-in has two forms. The client sends the API key as `Authorization: Bearer <key>`, or the person signs in to legivel from a client that supports MCP sign-in.
- The same account, limits and documents of the period apply as on the REST API.
- The setup page uses the server name `legivel`. Your client decides the full tool name, for example `mcp__legivel__render_pdf`. This file uses the short names.
- A setup that reads the key from the environment holds no secret. Never write the key into a file of the repository.
- claude.ai and the Claude desktop app do not take PDF files from tools yet. There the PDF does not reach the person. Use another path from SKILL.md.

## The ten tools

<!-- check:mcp-tools -->
- `render_pdf`: turns a Markdown document into a PDF. Uses one document.
- `get_usage`: reads the documents included and used in the period, and the plan limits. Read-only.
- `get_template_format`: returns the full template format, the formula functions, the barcode types, the fonts and the starters. Read-only.
- `list_templates`: lists the saved templates of the account. Read-only.
- `get_template`: returns one template with its body, its revision and its fields. Read-only.
- `create_template`: saves a new template.
- `update_template`: changes a template. Can overwrite it.
- `delete_template`: deletes a template for good.
- `preview_template`: returns pictures of the pages of a template with sample data. Uses no document. Read-only.
- `render_template`: fills a template with data and returns the PDF. Uses one document.
<!-- /check -->

Each tool carries `readOnlyHint` and `destructiveHint`. `update_template` and `delete_template` are marked destructive. Ask the person before you delete a template.

## render_pdf

Arguments: the 17 body fields of `POST /v1/render`, with the same names and meaning, and `idempotency_key`. See [api.md](api.md) for each field and for the 20 `features` switches. Only `markdown` is required. An unknown argument is refused.

| Argument | Notes |
| --- | --- |
| `markdown` | The whole document as one string. |
| `language` | A tag such as `en-GB`. Wins over the front matter. |
| `page` | `size`, `margin`, `header`, `footer`, `numbering`, `first`. See [page-setup.md](page-setup.md). |
| `features` | The same 20 switches as REST. |
| `resources` | `strict` (default) or `lenient`. |
| `output` | `resource` (default) or `upload`. |
| `upload_url` | Needed with `output: "upload"`. Refused with any other output. |
| `filename` | A file name such as `report.pdf`. The PDF takes its stem as the title when the document has no `title` and no level-1 heading. |
| `sign` | A seal with the account's own certificate. `true` is refused. See [standards-seals.md](standards-seals.md). |
| `idempotency_key` | The same rules as the REST header `Idempotency-Key`. |
| `format`, `papersize`, `width`, `height`, `margin`, `header`, `footer`, `page_numbering` | Older spellings of the `page` keys. Use `page`. |

```json
{
  "markdown": "---\ntitle: Quarterly report\n---\n\n# Quarterly report\n\nRevenue is up 12%.",
  "language": "en-GB",
  "page": { "size": "A4", "numbering": "Page {page} of {pages}" },
  "filename": "quarterly-report.pdf",
  "idempotency_key": "quarterly-report-2026-q3-v1"
}
```

The result with `output: "resource"`:

1. A `resource` item. Its `uri` is `legivel://render/latest.pdf`, its `mimeType` is `application/pdf`, and `blob` holds the PDF as Base64. Decode `blob` to get the file, unless your client saves it for you.
2. A `text` item with a JSON summary: `pages`, `bytes`, `sha256`, `signed`, `standards`, `warnings`, and `language` with `language_source` for a tagged PDF.
3. When there is something to tell about standards or language, a `text` item with sentences.

The result with `output: "upload"`: a `text` item with the JSON receipt (`uploaded`, `pages`, `bytes`, `sha256`, `status`, `standards`, `warnings`). No PDF is in the result.

`_meta` can carry `legivel/signature` (`signed`).

<!-- check:mcp-tool-arguments -->

## get_usage

| Tool | Arguments |
| --- | --- |
| `get_usage` | `period`: optional. A usage period id of the account, as a decimal string. |

The result is one `text` item with the JSON object that `GET /v1/usage` returns. See [api.md](api.md).

## Template tools

See [templates.md](templates.md) for the design path. Arguments in short:

| Tool | Arguments |
| --- | --- |
| `get_template_format` | None. |
| `list_templates` | None. |
| `get_template` | `template`: the id or the name. |
| `create_template` | `name`, and exactly one of `starter`, `markdown`, `html`, `body`. |
| `update_template` | `template`, `base_revision`, and any of `name`, `markdown`, `html`, `body`. |
| `delete_template` | `template`. |
| `preview_template` | `template`, `data`, `csv`, `today`, `first_page`, `page_count` (1 to 4), `dpi` (72 to 144). |
| `render_template` | `template`, `data`, `csv`, `today`, `idempotency_key`. |

<!-- /check -->

`render_template` has no `output`, `filename` or `sign` argument.

`today` is the date `TODAY()` gives in the template's formulas, `YYYY-MM-DD`. Default: today in UTC. To render the same PDF again later, send the date of the first render.

## Errors

- A failure inside a tool call is a tool result with `isError: true`. Its text is `<code>: <message>`. The codes are the ones in [errors-limits.md](errors-limits.md).
- `_meta` can carry details: `legivel/issues` (template data problems), `legivel/table` (a table that is too large).
- A tool call without a valid key or sign-in answers HTTP 401 `unauthorized`. Tell the person to check the setup of the client. Never ask for the key.
- HTTP 403 `insufficient_scope`: the sign-in did not allow the `mcp` scope. The person signs in again.
- HTTP 403 `origin_not_allowed`: the request came from a web page that the server does not serve.
- HTTP 429 `rate_limited` with `Retry-After`: wait, then call again.

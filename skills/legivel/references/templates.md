# Templates

Read this file when the same layout is rendered many times with new data: invoices, letters, labels, certificates.

Sources: [Templates API](https://legivel.com/docs/api/templates.md?ref=skill), [Template format](https://legivel.com/docs/templates/format.md?ref=skill), [Template editor](https://legivel.com/docs/templates.md?ref=skill), [MCP server](https://legivel.com/docs/mcp.md?ref=skill).

## Contents

- [What a template is](#what-a-template-is)
- [The design path with the MCP tools](#the-design-path-with-the-mcp-tools)
- [Data](#data)
- [The REST routes](#the-rest-routes)
- [Limits and refusals](#limits-and-refusals)

## What a template is

- A template is a saved document with fields. A field is a place where a value from the data goes.
- You save the template once. Then you send only the data, and the answer is the PDF.
- In Markdown and HTML, `{{customer.name}}` is a field. It reads `{"customer": {"name": "..."}}`.
- A table can read a list in the JSON data or a CSV text.
- Use a template when the layout stays the same and the data changes. For a single document, write Markdown and use `render_pdf`.
- A person can also design a template in the template editor at https://legivel.com/template-editor?ref=skill.

legivel generates the PDF in memory and never stores your Markdown or your PDFs. A template that the account saves is the exception: legivel stores it encrypted until the account deletes it. The data of a render is never stored.

## The design path with the MCP tools

Follow these steps in order.

1. **Read the format.** Call `get_template_format`. It returns the whole template format: the page, paragraphs, styles, fields and formats, the formula functions, tables, the barcode types, the fonts and the starters. Read it before you write or change a template body. This file does not repeat it.
2. **Create.** Call `create_template` with a `name` and exactly one source:
   - `starter`: `blank`, `invoice`, `letter`, `label` or `certificate`. The answer also carries `sample`: the `data` and `csv` of the starter, ready for the preview.
   - `markdown` or `html`: headings, paragraphs, lists, quotes, code and tables become items. Images are left out, and `left` counts them.
   - `body`: a complete template document, as the format describes it.
   The answer has the `id`, the `revision` and the `fields` that the template reads.
3. **Preview.** Call `preview_template` with `template` and sample `data` and `csv`. The result is one JPEG picture for each page, up to 4 pages, and a text item with `issues`. Look at each picture. A preview uses no document.
4. **Change.** Call `get_template` to read the `body` and the `revision`. Edit the body. Call `update_template` with the full `body` and `base_revision`, the revision you read.
5. **Preview again.** Repeat steps 3 and 4 until the pictures are right and `issues` is empty.
6. **Render.** Call `render_template` with `template`, `data` and `csv`. The result is the PDF as a `resource` item, then a `text` item with the template id, the revision, the page count and the size. Each render uses one document.

```json
{ "name": "Invoice", "starter": "invoice" }
```

```json
{
  "template": "Invoice",
  "data": { "invoice": { "number": "2026-0147" }, "customer": { "name": "Nordic Print Supplies AB" } },
  "csv": { "items": "item,qty,price\nPaper A4,8,22.5\n" },
  "idempotency_key": "invoice-2026-0147"
}
```

The field names in this example are an illustration. Read the real `fields` of the template from the answer of `create_template` or `get_template`.

Notes on the tools:

- `template` is the id or the name of the template.
- `update_template` keeps what you leave out. Send `name` to rename. Send `markdown`, `html` or `body` to replace the document.
- A save with an old `base_revision` is the tool error `template_version_conflict`. Read the template again, apply the change, and send the new revision.
- A template keeps only its current document. To keep a copy, read the template and create a new one from its `body`.
- `preview_template` also takes `first_page` (default 1), `page_count` (1 to 4, default 4) and `dpi` (72 to 144, default 96). Ask for later pages with `first_page`.
- An issue names the item by its path, such as `placed[3]` or `blocks[6]`, its page and a fix. An issue is data that does not fill the template, text that does not fit its box or table cell, an item that covers text, or an item past the page edge.
- In a preview picture, a missing field shows as `‹path›`. A graphic that does not draw shows as an empty frame.
- A layout issue is a warning. It never stops a render: `render_template` makes the PDF and returns the same problems as `warnings`.
- `delete_template` deletes the template and its images for good. Ask the person first.

## Data

`fields` names what the template reads: the data paths, the CSV table sources and the JSON list sources.

| Kind | Value | Where it goes |
| --- | --- | --- |
| text, number, date | string or number | A field in the text. Numbers, money and dates follow the format of the field. |
| list | array of objects | A table with one body row for each object. |
| CSV | text | A table bound to `csv:<name>`. The first row names the columns. The separator is a comma, a semicolon or a tab. |
| image | string | A PNG or JPEG as a Base64 data URL of at most 4 MB. A link is refused. |

- Every field that the template reads needs a value. An empty string is a value.
- A value is text in the PDF. It never becomes a link or a style.
- Data that does not fill the template is refused with `template_data_invalid`. `issues` names each path and what is wrong. No document is used.

## The REST routes

Every route takes `Authorization: Bearer $LEGIVEL_API_KEY`. `{id}` is the template id, or `name:` and the name, as in `/v1/templates/name:Invoice`.

| MCP tool | REST route | Notes |
| --- | --- | --- |
| `list_templates` | `GET /v1/templates` | Each entry has `id`, `name`, `revision`, `fields`. `limit` is the number of templates the plan keeps. |
| `create_template` | `POST /v1/templates` | Body: `name` and exactly one of `body`, `markdown`, `html`, `starter`. Answers 201. |
| `get_template` | `GET /v1/templates/{id}` | Returns `body`, `fields`, `revision`. |
| `update_template` | `PUT /v1/templates/{id}` | Body: `base_revision`, and any of `name`, `markdown`, `html`, `body`. |
| `delete_template` | `DELETE /v1/templates/{id}` | Answers 204. |
| `render_template` | `POST /v1/templates/{id}/render` | Answers 200 with `application/pdf`. |

- `POST /v1/templates` takes `starter` too. Send the template as exactly one of `body`, `markdown`, `html` or `starter`. For a template created from a `starter`, the answer also has `sample`: the starter's `data` and `csv`, ready to send to the render.
- The OpenAPI document lists no preview route. To preview, use the MCP tool `preview_template` or the template editor.
- `get_template_format` has no REST route. The same reference is the docs page [Template format](https://legivel.com/docs/templates/format.md?ref=skill).

The render route takes one of three body types:

- `application/json`: `data` (an object with the field values), `csv` (an object of CSV texts by table source) and `today` (a date `YYYY-MM-DD` for the `TODAY()` formula; the default is today in UTC).
- `text/csv`: the CSV of the first CSV table. Use it only for a template that reads nothing else.
- `multipart/form-data`: a `data` part with JSON, one `csv:<source>` part for each table and, when you set the date, a `today` part.

```bash
status=$(curl -sS -o render.tmp -D render.headers -w '%{http_code}' \
  -X POST "https://api.legivel.com/v1/templates/name:Invoice/render" \
  -H "Authorization: Bearer $LEGIVEL_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: invoice-2026-0147" \
  --data-binary @data.json)
if [ "$status" = "200" ]; then mv render.tmp invoice.pdf; else cat render.tmp; rm -f render.tmp; fi
```

Response headers of a template render: `x-legivel-pages`, `x-legivel-replay`, `x-legivel-warnings` (`layout_problem`, `key_unused`), `x-legivel-layout-problems` (up to ten problems as JSON) and `x-legivel-unused-keys`.

## Limits and refusals

- Saved templates: 3 on Free, 25 on Starter, 100 on Pro, 1,000 on Scale. A full plan answers 403 `template_limit_reached`.
- To create, change or delete a template, the account needs a verified email address.
- An account makes at most 60 such changes a minute. After that the answer is 429 `rate_limited`.
- A template over 2 MB answers 413.
- A name in use answers 409 `template_name_taken`.
- A source that is not a valid template document answers 400 `template_invalid` with the first problem.
- An unknown template answers 404 `not_found`.
- A render uses one document, and the page and time limits of the plan apply.
- A preview uses the hourly preview budget of the plan: 120 on Free, 600 on a paid plan. The editor shares this budget.
- The same `Idempotency-Key` with the same data returns the first PDF again at no charge. The same key with other data is refused.
- A PDF made from a template is not tagged. For an accessible PDF, render Markdown.
- The template sets its own page and options. A render key of `/v1/render`, such as `format`, is left unused.

# REST API

Read this file when you render with `curl`, with `scripts/render.py` or with your own HTTP code.

Sources: [Render a PDF](https://legivel.com/docs/api/render.md?ref=skill), [Read usage](https://legivel.com/docs/api/usage.md?ref=skill), [Templates](https://legivel.com/docs/api/templates.md?ref=skill), [Authentication](https://legivel.com/docs/authentication.md?ref=skill). The contract is the OpenAPI document at `https://api.legivel.com/v1/openapi.json`. It is public and needs no key.

## Contents

- [Base address and key](#base-address-and-key)
- [POST /v1/render](#post-v1render)
- [Body fields](#body-fields)
- [Features](#features)
- [The answer](#the-answer)
- [Idempotency](#idempotency)
- [Upload to your own storage](#upload-to-your-own-storage)
- [GET /v1/usage](#get-v1usage)
- [Template routes](#template-routes)

## Base address and key

- The base address is `https://api.legivel.com`.
- Every `/v1` route takes the header `Authorization: Bearer $LEGIVEL_API_KEY`. Two routes need no key: `GET /v1/openapi.json` and `GET /health`.
- A key starts with `lgvl_`. The account page shows it once. An account holds up to 10 keys.
- The key comes from the environment variable `LEGIVEL_API_KEY`. Never ask for it, print it or write it to a file.
- There is no SDK. Every call is a plain HTTP request.
- Call only the `/v1` routes. The routes of the web editor answer 403 `browser_only` to a script.
- API renders carry no watermark on any plan.

## POST /v1/render

The request body has one of two forms.

- `Content-Type: application/json`: a JSON object with the body fields below.
- `Content-Type: text/markdown`: the raw Markdown. Every field takes its default. Two query parameters work with this form: `?language=en-GB` and `?accessible=false`. With a JSON body, these query parameters are refused with 400 `invalid_request`.

Optional header: `Idempotency-Key`, 1 to 128 characters. See [Idempotency](#idempotency).

Save the body only when the status is 200. On an error the body is JSON, not a PDF.

```bash
status=$(curl -sS -o render.tmp -D render.headers -w '%{http_code}' \
  -X POST https://api.legivel.com/v1/render \
  -H "Authorization: Bearer $LEGIVEL_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: report-2026-q3-v1" \
  --data-binary @request.json)
if [ "$status" = "200" ]; then
  mv render.tmp report.pdf
  grep -i '^x-legivel-' render.headers
else
  cat render.tmp; rm -f render.tmp
fi
```

`scripts/render.py` does the same and prints one JSON line. Its exit codes: 0 the PDF is written, 2 wrong arguments or input, 3 no key, 4 the request or the document is refused, 5 the account must act, 6 try again later, 7 no answer from the network, 8 an answer the contract does not describe, 9 the PDF was rendered and counted but the file could not be written.

After exit 6, 7 or 9, run the script again with `--idempotency-key` and the `idempotency_key` of the JSON line. Without it, the script makes a new key and the retry uses a second document.

## Body fields

A JSON body carries these fields and no others. An unknown field answers 400 `invalid_request` and names the field. Such a refusal uses no document.

<!-- check:render-fields -->
- `markdown`: string, required. The Markdown source. An empty string answers 400 `empty_document`.
- `features`: object. The switches under [Features](#features).
- `output`: `"pdf"` (default), `"json"` or `"upload"`. See [The answer](#the-answer).
- `upload_url`: string. A pre-signed `https` PUT address on your own storage. Valid only with `output: "upload"`.
- `filename`: string. The name the file is offered under. The stem is cut to 80 characters and `.pdf` is enforced. The default is `document.pdf`.
- `sign`: object. A seal with the account's own certificate. See [standards-seals.md](standards-seals.md). `true` is refused.
- `resources`: `"strict"` (default) or `"lenient"`. What happens when an image or another linked file cannot be loaded or read. `strict` refuses the render. `lenient` draws a placeholder.
- `language`: string, at most 63 characters. The document language as a tag such as `en-GB`. It wins over the front matter.
- `page`: object with `size`, `margin`, `header`, `footer`, `numbering`, `first`. The same keys as the front matter `page:`. See [page-setup.md](page-setup.md).
- `format`: string. Older spelling of `page.size`. `page.size` wins.
- `width`: string or number. Older spelling of `page.size`, with `height`.
- `height`: string or number. Older spelling of `page.size`, with `width`.
- `margin`: string or number. Older spelling of `page.margin`.
- `papersize`: string. Another name for `format`.
- `header`: string, boolean or object. Older spelling of `page.header`.
- `footer`: string, boolean or object. Older spelling of `page.footer`.
- `page_numbering`: string, boolean or integer. Older spelling of `page.numbering`.
<!-- /check -->

Use the `page` object in new requests. The eight older spellings still work.

A request field wins over the same key in the front matter, key by key.

The PDF title comes from the front matter `title`, then the first level-1 heading, then the `filename` stem. Without any of them the title is `legivel.com document` and the render time in UTC.

## Features

Every switch has a snake_case name. An unknown or camelCase name answers 400 `invalid_request`.

<!-- check:features -->
- `mermaid`: boolean, default `true`. Draw `mermaid` fences as diagrams and charts.
- `mermaid_appendix`: boolean, default `false`. Put each diagram on a page of its own after the document, with a link where the diagram was written.
- `highlight`: boolean, default `true`. Color code blocks by language.
- `images`: boolean, default `true`. Draw the images the document references.
- `smart_typography`: boolean, default `true`. Set quotes, dashes and ellipses in their typographic forms.
- `tasks`: boolean, default `true`. Draw task list items as checkboxes.
- `emoji`: boolean, default `true`. Replace `:shortcode:` names with emoji.
- `math`: boolean, default `true`. Typeset math written in LaTeX notation.
- `barcode`: boolean, default `true`. Draw `barcode` fences.
- `svg`: boolean, default `true`. Draw SVG graphics as vectors.
- `html_blocks`: boolean, default `true`. Render HTML blocks and inline HTML with their styles.
- `bare_autolinks`: boolean, default `true`. Turn bare web and email addresses into links.
- `indented_code`: boolean, default `true`. Render blocks indented by four spaces as code.
- `embed_source`: boolean, default `false`. Attach the Markdown source to the PDF as `document.md`.
- `archive`: boolean, default `false`. Write the PDF to the archive rules. The PDF claims PDF/A-4, or PDF/A-4f when it carries attached files.
- `accessible`: boolean, default `true`. Tag the PDF for screen readers. The PDF claims PDF/UA-2 when the document meets it.
- `mathml`: boolean. Attach a MathML file to each formula. Without a value it is on for an accessible document with formulas.
- `standards`: `"best_effort"` (default) or `"strict"`. `strict` refuses a render that leaves out a requested standard.
- `theme`: `"light"` (default) or `"dark"`. A `theme:` key in the front matter wins over it.
- `hyphenation`: boolean. On when the document has a `language`, sent or in the front matter, and legivel has rules for that language. A detected language does not count.
<!-- /check -->

Three switches are off unless you send `true`: `mermaid_appendix`, `embed_source`, `archive`. Every other boolean switch is on unless you send `false`.

## The answer

A success is 200.

| `output` | Media type | Body |
| --- | --- | --- |
| `pdf` | `application/pdf` | The PDF. `Content-Disposition` names the file. |
| `json` | `application/json` | `pdf` (Base64), `pages`, `bytes`, `sha256`, `signed`, `standards`, `warnings`, `language`, `language_source`. Use it when the runtime cannot read a binary body. |
| `upload` | `application/json` | A receipt: `uploaded`, `pages`, `bytes`, `sha256`, `status`, `standards`, `warnings`, `language`, `language_source`. |

Response headers of a success:

| Header | Meaning |
| --- | --- |
| `X-Legivel-Pages` | The page count. Always present. |
| `X-Legivel-SHA256` | The SHA-256 of the bytes delivered. Always present. |
| `X-Legivel-Delivery` | `vector` on this route. Always present. |
| `X-Legivel-Standards` | The standards the PDF meets, such as `PDF/A-4f, PDF/UA-2`. Absent when it claims none. |
| `X-Legivel-Warnings` | The warning codes, such as `mathml_enabled, alt_text_missing`. Absent when there is none. |
| `X-Legivel-Language` | The document language the tagged PDF records. |
| `X-Legivel-Language-Source` | `document`, `detected` or `default`. |
| `X-Legivel-Replay` | `true` when the request replayed an earlier render. No document was used. |
| `X-Legivel-Signature` | `signed` when a seal was applied. |
| `X-Legivel-Resources-Failed` | `<failed>/<asked for>` when `resources: "lenient"` drew placeholders. |
| `X-Legivel-Resources-Failed-Ids` | The ids of those resources. |
| `X-Legivel-Fetch-Id` | The public identity that loaded the linked resources. |

`Cache-Control: no-store` and `Server-Timing` are always present.

An error is a JSON body with `code` and `error`. Act on `code`. See [errors-limits.md](errors-limits.md).

## Idempotency

- Send one `Idempotency-Key` per document and set of options, for example a document id and a content hash.
- The same key with the same document is a replay. It answers 200 with `X-Legivel-Replay: true` and uses no document.
- A key allows 2 replays on the Free plan and 5 on a paid plan. After that the answer is 429 `idempotency_replay_limit`.
- The same key with a different document answers 422 `idempotency_mismatch`.
- The same key while the first request still runs answers 409 `idempotency_in_progress` with `Retry-After`.
- A key lives 24 hours.
- When a render fails, the key is free again. A retry with the same key is a first attempt.
- A request that asks for a seal must not send `Idempotency-Key`. It is refused with 503 `signing_unavailable`.

## Upload to your own storage

With `output: "upload"`, legivel sends the PDF with one HTTP PUT to `upload_url` and answers with a receipt.

- `upload_url` is an absolute `https` address on a public host. Any other address answers 400 `invalid_request`.
- Sign the address for `Content-Type: application/pdf`. The PUT carries only `Content-Type` and `Content-Length`.
- legivel never stores, logs or repeats the address.
- When the storage does not accept the PDF, the answer is 424 `upload_failed`. `status` is the HTTP status of the storage. No document is used.
- Send an `Idempotency-Key` with every upload.

```json
{
  "markdown": "# Quarterly report",
  "output": "upload",
  "upload_url": "<pre-signed https PUT address>"
}
```

## GET /v1/usage

`GET https://api.legivel.com/v1/usage` reports the open period of the account. The optional query parameter `period` reads an earlier period.

```bash
curl -sS https://api.legivel.com/v1/usage -H "Authorization: Bearer $LEGIVEL_API_KEY"
```

| Field | Meaning |
| --- | --- |
| `plan` | The plan of the period. |
| `period_start`, `period_end` | The boundaries of the period. |
| `credits_included` | Documents the plan includes in the period. |
| `credits_granted` | Documents granted on top. |
| `credits_used` | Documents used in the period, editor downloads included. |
| `limits` | `markdown_kb`, `resources_mb`, `pages_max`, `timeout_s`, `concurrency`, `requests_per_min`, `previews_per_hour`. |
| `keys` | The documents used by each API key: `id`, `name`, `credits`. |

The API counts documents in its `credits` fields. One document is one credit.

Documents left = `credits_included` + `credits_granted` - `credits_used`.

## Template routes

| Route | Use |
| --- | --- |
| `GET /v1/templates` | List the templates of the account. |
| `POST /v1/templates` | Create a template from `markdown`, `html` or `body`. |
| `GET /v1/templates/{id}` | Read one template. |
| `PUT /v1/templates/{id}` | Change a template. Needs `base_revision`. |
| `DELETE /v1/templates/{id}` | Delete a template for good. |
| `POST /v1/templates/{id}/render` | Fill a template with data and get the PDF. |

`{id}` is the template id, or `name:` and the name. See [templates.md](templates.md).

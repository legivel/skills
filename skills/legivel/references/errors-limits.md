# Errors and limits

Read this file when a render fails, when a limit is close, or before a large document.

Sources: [Errors and quota](https://legivel.com/docs/errors.md?ref=skill), [Limits](https://legivel.com/docs/limits.md?ref=skill), [Pricing](https://legivel.com/pricing?ref=skill).

## Contents

- [The shape of an error](#the-shape-of-an-error)
- [Retry rules](#retry-rules)
- [Each code and what to do](#each-code-and-what-to-do)
- [Plan limits](#plan-limits)
- [What uses a document](#what-uses-a-document)

## The shape of an error

A REST error is a JSON body:

```json
{
  "code": "payload_too_large",
  "error": "The document, one of its resources or the request as a whole is over a size limit.",
  "reason": "markdown_limit",
  "limit": { "name": "markdown_kb", "value": 512, "plan": "free" }
}
```

- `code` is stable. Decide on `code`, never on the sentence in `error`.
- `reason` narrows the cause on some codes.
- `limit` names the limit that was hit: `name`, `value` and `plan`. The names are `markdown_kb`, `resources_mb`, `pages_max`, `timeout_s`, `concurrency`, `requests_per_min`, `resource_count`, `key_verifications`.
- `Retry-After` is a header with the seconds to wait. Only some codes send it.
- An MCP tool error is a result with `isError: true` and the text `<code>: <message>`. The codes are the same.

## Retry rules

- Retry a 429 or a 503 after the `Retry-After` seconds. Without the header, wait a few seconds.
- Retry with the same idempotency key, so the document counts once.
- Never send a 400, 402 or 422 again unchanged. The same input gives the same answer.
- Retry at most twice. Then tell the person what failed and show the `code`.
- A request with a seal carries no idempotency key. Send the certificate again on each attempt.

## Each code and what to do

The list has every code of the API. The status is in parentheses.

<!-- check:error-codes -->

### Key and account

- `unauthorized` (401): the key is missing or not valid. Tell the person to check that `LEGIVEL_API_KEY` holds a valid key, or to check the MCP setup. Never ask for the key in the conversation. Do not retry.
- `account_blocked` (403): the account is blocked. Tell the person to write to support@legivel.com. Do not retry.
- `email_unverified` (403): the email address of the account is not verified. Tell the person to open the link in the sign-up mail. Then call again.
- `plan_required` (403): the plan does not include what `reason` names, for example a seal on the Free plan. Tell the person. Offer the render without that feature. No document is used.
- `quota_exhausted` (402): no documents are left in the period. Read the usage. Tell the person the three ways on: wait for the next period, change the plan at https://legivel.com/pricing?ref=skill, or take the Markdown file to https://legivel.com/convert?ref=skill for a watermarked PDF. Do not retry.

### The request

- `invalid_request` (400): a field is missing, unknown, of the wrong type or out of range. The message names it. Fix that field and send the request again. Common causes: a camelCase name, `sign: true`, a placeholder other than `{page}`, `{pages}`, `{title}`, `{author}`, an `upload_url` without `output: "upload"`.
- `empty_document` (400): the request has no Markdown. Send the document.
- `not_found` (404): the path, the template or the usage period does not exist for this account. Check the id or the name.
- `method_not_allowed` (405): the path does not answer this HTTP method. Use a method from the `Allow` header.
- `browser_only` (403): the route belongs to the web app. Call the `/v1` routes.

### Size, pages and rate

- `payload_too_large` (413): the document or its resources are over a size limit. With a `limit`: make the Markdown or the images smaller, or tell the person that a larger plan raises this limit. With `reason: "preparation_limit"` and no `limit`: simplify the document. Use fewer or smaller images, simpler diagrams and smaller tables. When `table` is present, it names the table to shorten. A larger plan does not help in this case.
- `too_many_pages` (422): the document has more pages than the plan allows. Shorten or split the document, or tell the person that a larger plan raises the limit.
- `too_many_resources` (422): the document references more than 50 remote or 500 embedded resources. Reference fewer, or split the document.
- `render_timeout` (422): the render took longer than the plan allows. Simplify or split the document. Do not retry unchanged.
- `rate_limited` (429): too many requests a minute, or too many renders at the same time. Wait the `Retry-After` seconds. When `limit.name` is `concurrency`, let the running renders finish first.

### Images and other resources

- `resource_fetch_failed` (422 or 503): a linked resource could not be loaded. Check that its address is public and answers. Or embed the image as a `data:` URI. Or send `resources: "lenient"` to get a placeholder.
- `resource_invalid` (422): an image could not be read. `line` is its line in the Markdown. Replace the image, or send `resources: "lenient"`.

### Idempotency

- `idempotency_in_progress` (409): the first request with this key still runs. Wait the `Retry-After` seconds, then send it again with the same key.
- `idempotency_mismatch` (422): the key was used for a different document. Use a new key for this document.
- `idempotency_replay_limit` (429): the key was replayed as often as the plan allows. Render under a new key, which uses one document.

### The service

- `queue_full` (503): the render queue is full. Wait the `Retry-After` seconds, then retry with the same key. No document was used.
- `quota_unavailable` (503): the usage could not be checked. Wait a few seconds, then retry. No document was used.
- `render_unavailable` (503): no render capacity was available. Wait, then retry. If it stays, tell the person.
- `render_failed` (422 or 500): the document could not be rendered. Retry once. If it fails again, the document is at fault: remove the block you added last, or simplify it.
- `internal_error` (500): the service could not classify the failure. Wait, then retry once. If it stays, tell the person to write to support@legivel.com.

### Upload

- `upload_failed` (424): the storage at `upload_url` did not accept the PDF. `status` is the HTTP status of the storage. Get a fresh pre-signed address that is signed for `Content-Type: application/pdf`, then retry. No document was used.

### Seals

- `invalid_bundle` (400): the certificate in the request cannot be used. `reason` says why, for example `wrong_password`, `no_private_key`, `key_cert_mismatch` or `certificate_expired`. Tell the person. Never guess a password.
- `certificate_expired` (400): the certificate is past its validity. Tell the person to use a valid certificate.
- `unknown_signing_identity` (400): the account has no stored certificate with that name. Ask the person for the exact name.
- `signing_failed` (422): the PDF was rendered but not sealed. No unsealed PDF comes back. Retry once, then tell the person to check the certificate.
- `signing_unavailable` (503): sealing is not available for this request. Remove the idempotency key from a request with a seal. Otherwise wait and retry.
- `sign_not_available` (400): the requested delivery is never sealed. The watermarked delivery of the web app cannot be sealed. Seal through the API or the MCP server on a paid plan.
- `identity_limit` (400): the account stores as many certificates as it can. Only the account page answers this. The person deletes a stored certificate first.
- `certificate_name_taken` (409): another stored certificate uses that name. Only the account page answers this.

### Templates

- `template_invalid` (400): the template source is not a valid template document, or it names a font that is not offered. The message names the first problem. Read the format with `get_template_format`, fix the body and send it again.
- `template_data_invalid` (422): the data does not fill the template. `issues` names each path and what is wrong. Fix the data. No document was used.
- `template_name_taken` (409): another template of the account uses that name. Use another name.
- `template_limit_reached` (403): the account keeps as many templates as the plan allows. Ask the person which template to delete, or tell the person about a larger plan.
- `template_version_conflict` (409): the template was saved after the revision you read. Read it again, apply the change, and send the new revision as `base_revision`.
- `templates_unavailable` (503): templates cannot be read or stored now. Try again in a few minutes.

### Strict standards

These codes answer only with `features.standards: "strict"`. Status 422. `warnings` lists every warning of the render. No document is used.

- `language_missing`: the PDF has no document language. Send `language`, or set it in the front matter.
- `title_missing`: the PDF has no title. Set `title` in the front matter.
- `mathml_required`: the document has formulas and `mathml` is `false`. Remove `mathml: false`.
- `glyph_missing`: no font can draw some characters. The warning lists them. Remove or replace them.
- `unicode_invalid`: the text has characters that the standards forbid. Remove them.
- `private_use_text`: the text has characters from the Unicode Private Use Area. Replace them with standard characters.
- `engine_unsupported`: a requested standard cannot be written now. Send `standards: "best_effort"`.
- `plan_raster`: a standard was asked for on the watermarked delivery of the web app, which is a picture of each page. Only the web app answers this.

<!-- /check -->

## Plan limits

The limits apply to the account. Every API key, the MCP server and the editor share them. Read the live limits of the account with `get_usage` or `GET /v1/usage`.

Limits on one document:

| Plan | Markdown | Images and other resources | Pages | Render time |
| --- | --- | --- | --- | --- |
| Free | 512 KB | 1.5 MB | 20 | 30 s |
| Starter | 2,048 KB | 6 MB | 200 | 60 s |
| Pro | 4,096 KB | 12 MB | 1,000 | 90 s |
| Scale | 8,192 KB | 24 MB | 2,048 | 120 s |

Limits on the account:

| Plan | Documents a period | Requests a minute | Renders at the same time | Saved templates | Seals |
| --- | --- | --- | --- | --- | --- |
| Free | 100 | 5 | 1 | 3 | No |
| Starter | 1,000 | 30 | 2 | 25 | Yes |
| Pro | 10,000 | 120 | 5 | 100 | Yes |
| Scale | 100,000 | 600 | 20 | 1,000 | Yes |

- A period is one month.
- A document has at most 50 remote and 500 embedded resources on every plan.
- Embedded `data:` images count against the resource limit, not against the Markdown limit.
- Template previews: 120 an hour on Free, 600 an hour on a paid plan.
- Prices are on https://legivel.com/pricing?ref=skill. Do not state a price from memory.

Without an account, https://legivel.com/convert?ref=skill takes a Markdown file up to 256 KB and 20 pages. The PDF is watermarked. Images from other websites do not load there.

## What uses a document

- Only a PDF that the account receives uses a document.
- One successful render uses one document, however many pages it has.
- A refused or failed render uses no document.
- A replay with the same idempotency key uses no document.
- A template preview uses no document.
- A page count near the limit usually means a render time near the limit too.

# PDF standards and seals

Read this file when the person asks for an archival PDF, an accessible PDF, a PDF/A or PDF/UA file, or a seal (a digital signature with a certificate).

Sources: [Standards and warnings](https://legivel.com/docs/standards.md?ref=skill), [Seal PDFs](https://legivel.com/docs/sealing.md?ref=skill), [Render a PDF](https://legivel.com/docs/api/render.md?ref=skill).

## Contents

- [Accessible by default](#accessible-by-default)
- [The switches](#the-switches)
- [What each request claims](#what-each-request-claims)
- [Document language](#document-language)
- [Warnings](#warnings)
- [Strict mode](#strict-mode)
- [Seals](#seals)

## Accessible by default

Every PDF made from Markdown is accessible by default. It is a tagged PDF 2.0 file with its title and its document language. It claims PDF/UA-2 when the document meets it.

You do nothing to get this. To help the document meet PDF/UA-2:

- Set `title` and `language` in the front matter.
- Give each image that carries content an alternative text: `![Revenue by quarter](...)`.
- Give a diagram a description with the Mermaid lines `accTitle:` and `accDescr:`. A diagram `title` also serves.
- Do not send `mathml: false` for a document with formulas.

A PDF made from a template is not tagged.

## The switches

The switches go in `features` of the request. `archive`, `accessible` and `mathml` also work as keys in the front matter. A value in the request wins over the front matter.

| Switch | Default | Effect |
| --- | --- | --- |
| `accessible` | on | Tags, the title and the document language. `false` writes an untagged file, which is the smallest. |
| `archive` | off | `true` writes the PDF to the archive rules. The PDF claims PDF/A-4, or PDF/A-4f when it carries attached files. |
| `mathml` | automatic | One MathML file for each formula. An accessible PDF with formulas gets them by default. |
| `embed_source` | off | `true` attaches the Markdown source to the PDF as `document.md`. |
| `standards` | `best_effort` | `strict` refuses the render with 422 when the PDF cannot meet a requested standard. |

- You do not choose between PDF/A-4 and PDF/A-4f. legivel selects the level from the content.
- PDF/A-1, PDF/A-2, PDF/A-3 and PDF/A-4e are not available.
- With a `text/markdown` body, send `?accessible=false` in the address for an untagged file.

An archival PDF:

```json
{
  "markdown": "---\ntitle: Annual report\n---\n# Annual report",
  "language": "en-GB",
  "features": { "archive": true }
}
```

## What each request claims

| Request | Standards claimed |
| --- | --- |
| nothing | PDF/UA-2 |
| `accessible: false` | none |
| `archive: true` | PDF/A-4 and PDF/UA-2 |
| `archive: true` with `mathml` or `embed_source` | PDF/A-4f and PDF/UA-2 |
| `archive: true` with `accessible: false` | PDF/A-4 |
| a document with formulas | PDF/UA-2, with the warning `mathml_enabled`. With `archive`, PDF/A-4f. |
| formulas with `mathml: false` | none, with the warning `mathml_required` |

The PDF itself names only the standards it meets. Read them in the answer:

- REST: the headers `X-Legivel-Standards` and `X-Legivel-Warnings`. The `json` output and the upload receipt carry `standards` and `warnings`.
- MCP: the JSON summary carries `standards` and `warnings`, and a text item gives each warning as a sentence.

Tell the person which standards the PDF claims. Do not promise a standard before you read it in the answer.

## Document language

- An accessible PDF always records a document language.
- The language is the `language` of the request, else the `language` of the front matter.
- Without either, legivel detects the main language of the text. When the text does not show it clearly, the language is `en`.
- The answer names the language and its source: `document`, `detected` or `default`.
- A detected or default language goes into the tags only. The text is not hyphenated. To hyphenate, set `language`.

## Warnings

A warning never stops a render in `best_effort` mode. It tells what was left out.

| Code | Meaning | What to do |
| --- | --- | --- |
| `language_missing` | The PDF has no document language. | Set `language`. |
| `title_missing` | The PDF has no title. | Set `title` in the front matter. |
| `mathml_required` | Formulas with `mathml: false`. The PDF does not claim PDF/UA-2. | Remove `mathml: false`. |
| `glyph_missing` | No font can draw a character. The warning lists each one. | Remove or replace these characters. |
| `unicode_invalid` | The text has U+0000, U+FEFF or U+FFFE. The PDF claims no standard. | Remove these characters. |
| `private_use_text` | The text has characters from the Unicode Private Use Area. The PDF does not claim PDF/UA-2. | Replace them with standard characters. |
| `alt_text_missing` | An image has no alternative text. It is marked as decoration. | Give each image with content an alternative text. |
| `tagging_enabled` | `mathml` with `accessible: false`. Tagging is turned on. | Nothing. |
| `mathml_enabled` | The document has formulas. The MathML files are added. | Nothing. |
| `plan_raster` | A standard was asked for on the watermarked download of the web app. | Use a PDF without a watermark. |
| `engine_unsupported` | A requested standard cannot be written now. | Try again later. |

## Strict mode

With `features.standards: "strict"`, a warning that leaves out a requested standard refuses the render with 422 and the same code. `glyph_missing` also refuses. The error body lists every warning in `warnings`. No document is used.

PDF/UA-2 counts as requested unless you send `accessible: false`. For a strict render that asks for PDF/A alone, send `archive: true` with `accessible: false`.

Use strict mode only when the person needs the standard for certain, as in an archive pipeline.

## Seals

A seal is a certificate-based digital signature that legivel writes into the finished PDF. The technical names stay: the PDF carries a PDF digital signature, and the request field is `sign`.

What a seal does:

- legivel applies the seal on the instruction of the account, with the certificate of the account.
- A reader that checks the seal can tell if the bytes of the PDF changed after the seal, and which certificate was used.
- The seal is invisible. It adds no stamp, image or page.
- legivel has no certificate of its own. Every seal uses a certificate that the account supplies.

What you never say about a seal:

- Do not call a seal "qualified".
- Do not say that a seal shows the approval of a person.
- Do not say that a seal equals a handwritten signature.
- Do not say that a PDF reader trusts the seal automatically. Trust depends on the certificate chain and on the settings of the reader.
- Say "seal" and "your own certificate".

Who can seal:

- Sealing is on every paid plan, from Starter up. On the Free plan a valid request with a seal answers 403 `plan_required` and uses no document.
- Seals work through the REST API and the MCP server. The editor does not seal.
- Only a full, vector PDF can be sealed. The watermarked delivery is never sealed: a seal asked for there is refused with `sign_not_available`.

Use one form of the `sign` field only: the certificate stored in the account.

| Field | Value |
| --- | --- |
| `certificate` | The name the certificate was stored under |

The API also accepts a certificate sent with the request. Do not use that form. A private key or its password in a request passes through the conversation, a command line or a file. If the account has no stored certificate, tell the person to store one on the account page.

Optional: `reason`, `location`, `contact`, each up to 200 characters. They describe the seal. They do not change whose certificate is used.

```json
{
  "markdown": "# Approved invoice",
  "sign": { "certificate": "Acme certificate", "reason": "Quarterly close" }
}
```

Rules for an agent:

- `sign: true` is refused with 400 `invalid_request`. A seal names a stored certificate. `sign: false` or no `sign` gives an unsealed PDF.
- Use the stored certificate only. Ask the person for the name of the stored certificate. The person stores a certificate on the account page.
- Never ask for a certificate file, a private key or its password in the conversation. Never print or log them.
- Do not send an idempotency key with a seal over REST. The request is refused with 503 `signing_unavailable`.
- A request that asks for a seal never returns an unsealed PDF. If the seal cannot be applied, the request fails.
- A sealed answer carries `X-Legivel-Signature: signed` (REST) or `_meta["legivel/signature"]` (MCP). In the JSON summary, `signed` is `true`. Check it before you tell the person that the PDF is sealed.
- A self-signed test certificate seals like any other. A reader reports it as untrusted.

Seal errors (`invalid_bundle`, `certificate_expired`, `unknown_signing_identity`, `signing_failed`, `signing_unavailable`, `sign_not_available`) are in [errors-limits.md](errors-limits.md).

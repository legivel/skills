# Page setup

Read this file when the document needs a page size, margins, a header, a footer, page numbers, a title page or a landscape page.

Source: [What renders, page format and header, footer and page numbers](https://legivel.com/docs/markdown.md?ref=skill). Live examples: https://legivel.com/examples/page-setup?ref=skill.

## Contents

- [Where the settings go](#where-the-settings-go)
- [Size](#size)
- [Margins](#margins)
- [Header and footer](#header-and-footer)
- [Placeholders](#placeholders)
- [Page numbers](#page-numbers)
- [Title page](#title-page)
- [Recipes](#recipes)

## Where the settings go

Write the page settings under one `page` key in the front matter. The JSON request and the MCP tool `render_pdf` take the same `page` object.

```yaml
---
title: Annual report
page:
  size: A4
  margin: 20mm
  header: "{title}"
  numbering: Page {page} of {pages}
  first: false
---
```

```json
{ "markdown": "# Report", "page": { "size": "Letter", "margin": "1in 0.75in" } }
```

- A request setting wins over the front matter, key by key.
- The default page is A4 with margins of 54 pt and the page number `1 / 12` in the center of the footer.
- An unknown key under `page`, an unknown paper name or unit, or a value out of range answers 400 `invalid_request`. The message names the problem.
- Put the settings in the front matter when the document must render the same on every path, also on https://legivel.com/convert?ref=skill.

## Size

`size` takes a paper name or two lengths.

- Paper names: `A0` to `A10`, `B0` to `B10`, `C3` to `C6`, `DL`, `JIS-B4`, `JIS-B5`, `Letter`, `Legal`, `Tabloid`, `Ledger`, `Executive`, `Statement`, `Half-Letter`. Case does not matter.
- Add `landscape` or `portrait` after the name: `size: A4 landscape`.
- B sizes are ISO. Use `JIS-B5` for the Japanese B5.
- For any other page, write the width and the height: `size: 210mm 99mm`.
- A length is a number and a unit: `pt`, `mm`, `cm` or `in`.
- Each side is between 10 mm and 2 m.

## Margins

`margin` follows the CSS order.

| Values | Meaning |
| --- | --- |
| `20mm` | Every side |
| `20mm 15mm` | Top and bottom, then left and right |
| `20mm 15mm 25mm` | Top, then left and right, then bottom |
| `20mm 15mm 25mm 15mm` | Top, right, bottom, left |

- The margins must leave at least half of the page width and height for the text.
- Without `margin`, a page under 152 mm on its short side gets smaller margins.
- A header or footer of several lines makes its margin taller to fit.

## Header and footer

`header` and `footer` take one of four forms.

| Form | Effect |
| --- | --- |
| A string | The text goes in the center. |
| An object with `left`, `center`, `right` | One text for each position. |
| `false` or `none` | No header, or no footer. |
| `true` | The default: no header text, and the page number in the footer. |

```yaml
page:
  header:
    left: "**{title}**"
    right: |
      Acme Ltd
      *{author}*
  footer:
    left: "*Confidential*"
    right: acme.example
```

- Each text is inline Markdown: bold, italic, code and strikethrough.
- A link keeps its color but is not clickable in a header or a footer.
- For several lines, write `|` after the key and indent the lines under it.
- Each position holds at most 5 lines of at most 100 characters.
- A footer with only `left` or `right` keeps the page number in the center.
- A text at the position of the page number replaces the number.

## Placeholders

Four placeholders work in a header, a footer and a numbering text.

| Placeholder | Value |
| --- | --- |
| `{page}` | The number of the page |
| `{pages}` | The number of the last page |
| `{title}` | The `title` of the front matter. Empty without one. |
| `{author}` | The `author` of the front matter. Empty without one. |

- Any other text in braces answers 400 `invalid_request`. There is no `{date}`. Write the date as text.
- In YAML, put a value that starts with `{` or `*` in quotes: `center: "{title}"`.

## Page numbers

`numbering` takes a short value or an object.

| Value | Effect |
| --- | --- |
| `Page {page} of {pages}` | The text of the page number |
| `1`, `a`, `A`, `i`, `I` | The number style: digits, letters, or roman numerals |
| `false` or `none` | No page numbers |
| an object | `style`, `text`, `position`, `start` |

```yaml
page:
  numbering:
    style: i
    text: Page {page} of {pages}
    position: footer right
    start: 3
```

- `position` is `header` or `footer`, then `left`, `center` or `right`. The default is `footer center`.
- `start` is the number of the first page, from 1 to 9999.
- The default text is `{page} / {pages}`.
- In a JSON request, `start` is a number and `first` is `true` or `false`.

## Title page

`first: false` removes the header, the footer and the page number from the first page only.

```yaml
---
title: Annual report
page:
  first: false
  header: "{title}"
---

# Annual report

\newpage

## 1. Summary
```

## Recipes

| Document | Front matter `page:` |
| --- | --- |
| Report | `size: A4`, `numbering: Page {page} of {pages}`, `first: false` |
| US business letter | `size: Letter`, `margin: 0.75in`, a `header` with `left` and `right` blocks |
| Slide-like handout | `size: A4 landscape`, `margin: 15mm` |
| Ticket | `size: 210mm 99mm`, `margin: 9mm 12mm`, `header: none`, `numbering: false` |
| Label | `size: 100mm 150mm`, `margin: 6mm`, `header: none`, `numbering: false` |

Full documents: [a memorandum on US Letter](https://legivel.com/examples/page-setup/letterhead.md?ref=skill), [assets/examples/ticket.md](../assets/examples/ticket.md), [assets/examples/label.md](../assets/examples/label.md).

The older flat keys still work at the top level of the front matter: `format` (or `papersize`), `width`, `height`, `margin`, `header`, `footer`, `page-numbering`. A key under `page` wins. Use `page` in new documents.

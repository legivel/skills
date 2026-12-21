# Markdown that legivel renders

Read this file when you write the document and need the exact syntax of a block, an inline mark, the front matter, images or HTML.

Source: [What renders](https://legivel.com/docs/markdown.md?ref=skill). Each feature has a live example with its Markdown and its PDF under https://legivel.com/examples?ref=skill.

## Contents

- [Front matter](#front-matter)
- [Blocks](#blocks)
- [Inline marks](#inline-marks)
- [Images](#images)
- [HTML and CSS](#html-and-css)
- [Code blocks](#code-blocks)
- [SVG](#svg)
- [Language, hyphenation and scripts](#language-hyphenation-and-scripts)
- [Theme](#theme)
- [What legivel does not take](#what-legivel-does-not-take)

## Front matter

The front matter is YAML between two `---` lines at the top of the document. It does not print.

```yaml
---
title: Annual report
author: Finance office
language: en-GB
theme: light
page:
  size: A4
  margin: 20mm
---
```

| Key | Effect |
| --- | --- |
| `title` | The title in the PDF metadata. The placeholder `{title}` reads it. |
| `author` | The author in the PDF metadata. The placeholder `{author}` reads it. |
| `language` | The document language, such as `en-GB`, `de` or `ro`. It turns on hyphenation and goes into the PDF. |
| `hyphenation` | `false` turns automatic hyphenation off. |
| `theme` | `light` or `dark` pages. |
| `page` | `size`, `margin`, `header`, `footer`, `numbering`, `first`. See [page-setup.md](page-setup.md). |
| `archive`, `accessible`, `mathml` | PDF standards. See [standards-seals.md](standards-seals.md). |

- A field of the request wins over the same key in the front matter.
- Without a `title`, the PDF takes the first level-1 heading, then the file name. Set `title` anyway.
- In YAML, put a value that starts with `{` or `*` in quotes: `header: "{title}"`.

## Blocks

| Feature | Syntax | Notes |
| --- | --- | --- |
| Headings | `#` to `######` | Each heading is a bookmark in the PDF outline. |
| Table of contents | `[TOC]` on a line of its own | Lists the headings down to level 3 with page numbers, leader dots and links. `[[_TOC_]]` works the same. |
| Page break | `\newpage` on a line of its own | The next block starts on a new page. |
| Hard line break | two spaces or a backslash at the end of the line | |
| Quote | `> text` | Quotes nest and hold lists. |
| Alert | `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]` | The first line of a quote. |
| Callout | `:::note`, `:::tip`, `:::info`, `:::important`, `:::warning`, `:::caution`, `:::danger` | Close with a line of `:::`. Title: `:::tip Title`. Only at the top level of the document. |
| Bullet list | `- item` | Nest with two spaces. |
| Ordered list | `1. item` | Numbered again automatically. |
| Task list | `- [ ] open`, `- [x] done` | Clickable checkboxes in the PDF. |
| Definition list | the term on one line, then `: definition` | |
| Table | pipe table with `\|:---\|`, `\|:---:\|`, `\|---:\|` | The header row repeats on every page. Grid tables with `+---+` borders are not supported. |
| Rule | `---`, `***` or `___` | |
| Code | fenced block with a language | See [Code blocks](#code-blocks). |
| Diagram or chart | `mermaid` fence | See [diagrams.md](diagrams.md). |
| Barcode or QR code | `barcode` fence | See [barcodes.md](barcodes.md). |
| SVG | `svg` fence | See [SVG](#svg). |
| Display math | `$$ ... $$` | See [math.md](math.md). |

An example of the less common blocks:

```markdown
[TOC]

## Terms

Net price
: The price without tax.

> [!WARNING]
> Check the totals before you send the invoice.

:::tip Before you print
Use A4 paper.
:::

- [x] Draft
- [ ] Review

\newpage

## Appendix
```

## Inline marks

| Feature | Syntax |
| --- | --- |
| Bold, italic | `**bold**`, `*italic*` |
| Code | `` `code` `` |
| Strikethrough | `~~text~~` |
| Highlight | `==text==` |
| Keyboard key | `<kbd>Ctrl</kbd>` |
| Superscript, subscript | `<sup>2</sup>`, `<sub>2</sub>` |
| Link | `[text](https://example.com)`, `<https://example.com>` |
| Link inside the PDF | `[text](#heading)` jumps to that heading |
| Footnote | `text[^1]` and `[^1]: The note.` |
| Emoji | color emoji, and about 140 shortcodes such as `:rocket:` |
| Inline math | `$a^2 + b^2 = c^2$` |

Smart typography is on: straight quotes become typographic quotes, `--` becomes an en dash, `---` an em dash and `...` an ellipsis. Code stays as typed.

## Images

- Write each image as a web address or as a data URI: `![alt](https://example.com/chart.png)` or `![alt](data:image/png;base64,...)`.
- A file path such as `images/chart.png` does not load. A request carries only the Markdown. Convert a local image to a data URI.
- A linked image is a JPEG, PNG, GIF, WebP or SVG file.
- A data URI renders on every plan and on https://legivel.com/convert?ref=skill.
- An image linked from the web loads only for an account that has documents left. legivel loads it at each render and never stores it.
- With `resources: "strict"` (the default), one image that cannot be loaded refuses the whole document. With `resources: "lenient"`, a placeholder takes its place and the answer reports it.
- Give each image that carries content an alternative text. An image with empty alternative text is treated as decoration.
- A document holds at most 50 remote and 500 embedded resources.

To embed a local PNG:

```bash
printf '![Logo](data:image/png;base64,%s)\n' "$(base64 < logo.png | tr -d '\n')"
```

## HTML and CSS

- A block of HTML on its own lines renders as HTML, with its inline styles.
- A `<style>` element inside the block applies to that block only.
- Tables with merged cells (`rowspan`, `colspan`), `<div>` and `<section>` layouts with flex or grid, and inline SVG work this way.
- Inline HTML in a paragraph renders with its styles too.
- legivel does not run JavaScript.

```markdown
<div style="display: flex; gap: 12px;">
  <div style="flex: 1; border: 1px solid #ccc; padding: 8px;">Left</div>
  <div style="flex: 1; border: 1px solid #ccc; padding: 8px;">Right</div>
</div>
```

Examples: [embedded HTML and CSS](https://legivel.com/examples/text-structure/embedded-html-css.md?ref=skill), [flex and grid layouts](https://legivel.com/examples/text-structure/html-layout-flex-grid.md?ref=skill).

## Code blocks

- A fenced block with a language name gets syntax colors.
- 23 languages and their variants: c, json, bash, python, javascript, rust, swift, go, java, html, css, sql, yaml, toml, c#, php, powershell, ruby, lua, dart, r, perl, vb. TypeScript and Kotlin are among the variants.
- `theme=dark` or `theme=light` after the language sets the colors of one block: ```` ```bash theme=dark ````.
- When the document contains a fence, write an outer fence with more backticks than the inner one.

## SVG

An `svg` fence renders as vector art. The body has one of three forms:

````markdown
```svg
<svg viewBox="0 0 200 100" width="200" height="100">
  <rect x="10" y="10" width="180" height="80" rx="12" fill="#1a3a8f"/>
</svg>
```

```svg
M12 2 L2 22 H22 Z
```

```svg
d: M20 80 L50 20 L80 80 Z
fill: none
stroke: #1a3a8f
stroke-width: 3
width: 120
```
````

- A full SVG document renders as it is.
- Bare path data takes the text color.
- `key: value` lines set `d`, `fill`, `stroke`, `stroke-width`, `width` and more.
- A body that is not valid SVG prints as a code block.
- An SVG must not refer to other files.

## Language, hyphenation and scripts

- Set `language` in the front matter or in the request. Use a tag such as `en-US`, `en-GB`, `de`, `fr`, `es`, `pt`, `ro`, `ru` or `uk`.
- Hyphenation is automatic when the document has a language and legivel has rules for it. Without a language, words are not hyphenated.
- legivel hyphenates 69 languages. The docs list the 77 language tags and their aliases. Read the list at https://legivel.com/docs/markdown.md?ref=skill before you use a rare tag.
- `hyphenation: true` for a language without rules answers 400 `invalid_request`. Leave `hyphenation` out and legivel decides.
- Fonts cover Latin, Greek, Cyrillic, Chinese, Japanese, Korean, Arabic, Hebrew, Thai, Devanagari and many more scripts, and color emoji.
- Right-to-left scripts and mixed directions are supported.
- Chinese takes simplified shapes for `zh-CN` and traditional shapes for `zh-TW`. Set the language for a Chinese document.
- A block in another language: `::: {lang=ar dir=rtl}` and a closing `:::` line.

## Theme

`theme: dark` in the front matter gives dark pages. `features.theme: "dark"` in the request does the same. The front matter wins.

## What legivel does not take

- legivel takes Markdown. It does not convert Word or Office files.
- It does not print web pages.
- It does not run JavaScript.
- It does not read, fill in or edit an existing PDF.

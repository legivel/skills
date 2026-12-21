# Example documents

Five short documents in legivel Markdown. Each one starts from a live example on https://legivel.com/examples?ref=skill, which has the full Markdown and the rendered PDF.

Use a file as the starting point for a document of the same kind. Replace the sample content with the content of the person. Every name, number and account detail in these files is invented.

| File | What it shows | Live example: Markdown | Live example: PDF |
| --- | --- | --- | --- |
| [report.md](report.md) | Front matter with a language, a definition list, `[TOC]`, a table, a flowchart, a display formula, a bar chart with settings, a footnote | https://legivel.com/examples/documents/monthly-report.md?ref=skill | https://legivel.com/examples/documents/monthly-report.pdf?ref=skill |
| [invoice.md](invoice.md) | A totals table, a SEPA payment QR code with `data: |` and a width, a Code 128 barcode with a label | https://legivel.com/examples/barcodes-qr-codes/invoice-payment-qr-code.md?ref=skill | https://legivel.com/examples/barcodes-qr-codes/invoice-payment-qr-code.pdf?ref=skill |
| [letter.md](letter.md) | A business letter: an SVG letterhead, an address block with line breaks, a price table, an SVG signature, a footnote | https://legivel.com/examples/svg-graphics/letterhead.md?ref=skill | https://legivel.com/examples/svg-graphics/letterhead.pdf?ref=skill |
| [ticket.md](ticket.md) | A custom page of 210 mm by 99 mm, no header, no page number, a QR code | https://legivel.com/examples/page-setup/custom-page-size.md?ref=skill | https://legivel.com/examples/page-setup/custom-page-size.pdf?ref=skill |
| [label.md](label.md) | A label page of 100 mm by 150 mm, a GS1-128 barcode with a serial shipping container code, a tracking QR code | https://legivel.com/examples/barcodes-qr-codes/shipping-label.md?ref=skill | https://legivel.com/examples/barcodes-qr-codes/shipping-label.pdf?ref=skill |

## How each file differs from its live example

- `report.md`: shorter. Fewer rows and sections, and a smaller flowchart.
- `invoice.md`: shorter, with a `language` in the front matter. The same payment QR code; the Code 128 barcode has the same data and is lower.
- `letter.md`: the same document, with a `language` in the front matter.
- `ticket.md`: the same document, with a `language` in the front matter and without the last line, which explains the page size.
- `label.md`: shorter, and it adds a `page:` key for a label of 100 mm by 150 mm with smaller codes. The live example prints on A4 and also has an ITF-14 code, a Data Matrix, a customs table, an alert and a task list.

## More examples

- Every example with its Markdown: https://legivel.com/llms.txt?ref=skill
- A research paper: https://legivel.com/examples/documents/research-paper.md?ref=skill
- A memorandum on US Letter with a letterhead of three lines on each side: https://legivel.com/examples/page-setup/letterhead.md?ref=skill
- A boarding pass and an event ticket: https://legivel.com/examples/barcodes-qr-codes/boarding-pass-ticket.md?ref=skill

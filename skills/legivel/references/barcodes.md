# Barcodes and QR codes

Read this file when the document needs a barcode or a QR code: a payment QR code on an invoice, a ticket code, a shipping label, a product code.

Source: [What renders, barcodes and QR codes](https://legivel.com/docs/markdown.md?ref=skill). Live examples: https://legivel.com/examples/barcodes-qr-codes?ref=skill.

## Contents

- [The two forms of the fence](#the-two-forms-of-the-fence)
- [The 21 types](#the-21-types)
- [Options for QR codes and other 2D codes](#options-for-qr-codes-and-other-2d-codes)
- [Options for linear codes](#options-for-linear-codes)
- [GS1 data](#gs1-data)
- [Payment QR code](#payment-qr-code)
- [When the data is wrong](#when-the-data-is-wrong)

## The two forms of the fence

A `barcode` fence becomes a vector barcode at that place.

The full form has `key: value` lines. `type` and `data` are required.

````markdown
```barcode
type: qr
data: https://example.com/menu
ec: H
width: 220
```
````

The raw form names the type after `barcode`. The body is only the data.

````markdown
```barcode ean13
4006381333931
```
````

## The 21 types

| Type | `type` value | Typical use |
| --- | --- | --- |
| QR | `qr` | Links, payments, tickets |
| Micro QR | `microqr` | Short data on a very small mark |
| Rectangular Micro QR (rMQR) | `rmqr` | The edge of a label |
| EAN-13 | `ean13` | Retail products |
| EAN-8 | `ean8` | Small retail packs |
| UPC-A | `upca` | Retail products in North America |
| UPC-E | `upce` | Small packs in North America |
| Code 128 | `code128` | Parcels, shelf labels. GS1-128 with `gs1: true` |
| Code 39 | `code39` | Asset tags |
| Code 93 | `code93` | Logistics |
| Codabar | `codabar` | Libraries, blood banks |
| ITF | `itf` | Pairs of digits |
| ITF-14 | `itf14` | Outer cartons |
| MSI | `msi` | Shelf and inventory labels |
| GS1 DataBar Omnidirectional | `databar` | Fresh food |
| GS1 DataBar Limited | `databar-limited` | Very small packs |
| GS1 DataBar Expanded | `databar-expanded` | A product code with weight or price |
| Data Matrix | `datamatrix` | Electronics, medicine packs |
| PDF417 | `pdf417` | Boarding passes, shipping documents |
| Aztec | `aztec` | Train and event tickets |
| MaxiCode | `maxicode` | Parcel sorting |

## Options for QR codes and other 2D codes

| Key | Values | Example |
| --- | --- | --- |
| `ec` | The error-correction level. QR: `L`, `M`, `Q`, `H`. PDF417 and Aztec take a number. | `ec: H` |
| `width` | The width of the code | `width: 220` |
| `module-shape` | Such as `rounded`, `dot`, `classy-rounded` | `module-shape: rounded` |
| `module-color` | A hex color | `module-color: #0f766e` |
| `module-gradient` | `linear <angle> <color> <color>` or `radial <color> <color>` | `module-gradient: linear 45 #1a3a8f #d53f2a` |
| `corner-square-shape`, `corner-square-color` | The three corner squares | `corner-square-shape: rounded` |
| `corner-dot-shape`, `corner-dot-color` | The dots in the corners | `corner-dot-color: #f59e0b` |
| `background` | A hex color | `background: #eef2ff` |
| `logo` | An image as a `data:` URI, in the middle of the code | `logo: data:image/png;base64,...` |
| `logo-size` | The size of the logo | `logo-size: 0.22` |
| `version` | A fixed size for Micro QR | `version: M3` |
| `fixed-height` | A fixed height for rMQR | `fixed-height: 9` |
| `dm-shape` | `rectangle` for a rectangular Data Matrix | `dm-shape: rectangle` |

- A logo covers part of the data. Set `ec: H` with a logo.
- Keep a dark code on a light background, so scanners read it.

Styled example: [styled QR codes](https://legivel.com/examples/barcodes-qr-codes/styled-qr-codes.md?ref=skill).

## Options for linear codes

| Key | Values | Example |
| --- | --- | --- |
| `width`, `height` | The size of the code | `width: 280` |
| `label` | The text under the bars. `none` hides it. | `label: Payment reference 2026-0418` |
| `label-position` | `below`, `above`, `inside-bottom`, `inside-top` | `label-position: above` |
| `label-size`, `label-color` | The size and the color of the text | `label-size: 16` |
| `module-color` | The color of the bars | `module-color: #1a3a8f` |
| `gs1` | `true` for GS1-128 with Code 128 | `gs1: true` |
| `check` | The check-digit mode of MSI | `check: mod1010` |

A linear code prints its data under the bars by default. EAN codes keep their split-digit label.

````markdown
```barcode
type: code128
data: PKG-7731-0426-NL
label-position: above
width: 280
height: 100
```
````

## GS1 data

Write GS1 application identifiers in brackets, or separate fields with `{FNC1}`.

````markdown
```barcode
type: code128
data: (00)376104250021234569
gs1: true
width: 320
height: 110
```

```barcode databar-expanded
(01)98898765432106(3202)012345(3922)0795
```
````

## Payment QR code

A SEPA payment QR code is a `barcode` fence of type `qr` whose `data` has several lines. Write `data: |`, then the lines of the European payment QR format, each indented by two spaces. An empty line is an empty field. The options after the lines apply: `width: 150` prints the code about 4 cm wide.

````markdown
```barcode
type: qr
data: |
  BCD
  002
  1
  SCT
  COBADEFFXXX
  Meridian Design Studio
  DE89370400440532013000
  EUR10172.40

  2026-0418

  Invoice 2026-0418
width: 150
```
````

The lines in order: `BCD`, the version, the character set, `SCT`, the BIC, the name of the account holder, the IBAN, `EUR` and the amount, the purpose (empty here), the structured reference, the free text (empty here), and a note.

- Do not use the raw form for a payment code. It takes no options and prints the code about 9 cm wide, which can push an invoice to a second page.
- Take every payment detail from the person. Never invent an IBAN, a BIC or an amount.
- The amount in the code must equal the total on the invoice. legivel does not check the payment details.
- See the full invoice: [assets/examples/invoice.md](../assets/examples/invoice.md).

## When the data is wrong

- An option that the type cannot use is ignored with a warning. The barcode still renders.
- Data that the type rejects prints as a code block with the reason. Examples: letters in an EAN-13, a wrong check digit.
- The render still succeeds and uses a document. So check the data before the render: the number of digits and the check digit.
- With `features.barcode: false`, every `barcode` fence prints as code.
- A barcode is vector art. It scans from print and from a screen.

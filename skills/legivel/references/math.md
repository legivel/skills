# Math

Read this file when the document has formulas.

Source: [What renders, math](https://legivel.com/docs/markdown.md?ref=skill). Live examples: https://legivel.com/examples/latex-math?ref=skill.

## Syntax

- Write math in LaTeX notation.
- Inline: `$ ... $` inside a line of text.
- Display: `$$ ... $$` on a line of its own.
- legivel typesets formulas as vector glyphs. They stay sharp at any zoom.

```markdown
The roots of $ax^2 + bx + c = 0$ are $x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$.

$$ P = 1 - \frac{1}{N} \sum_{i=1}^{N} \min\!\left( 1, \frac{\max(0, d_i - 3)}{12} \right) $$
```

## What is supported

Each row is used in a live example.

| Group | Notation |
| --- | --- |
| Fractions and roots | `\frac`, `\dfrac`, `\cfrac`, `\binom`, `\sqrt`, `\sqrt[n]{}` |
| Sums, integrals, limits | `\sum_{k=0}^{n}`, `\int_a^b`, `\lim_{n \to \infty}` |
| Greek letters | `\alpha` to `\omega`, `\Gamma` to `\Omega`, `\varepsilon`, `\varphi` |
| Accents and vectors | `\vec`, `\hat`, `\bar`, `\dot`, `\ddot` |
| Alphabets | `\mathbb`, `\mathcal`, `\mathfrak`, `\mathbf`, `\mathsf`, `\mathtt`, `\mathrm` |
| Text and operators | `\text{...}`, `\operatorname{...}` |
| Matrices | `pmatrix`, `bmatrix`, `vmatrix`, `smallmatrix` |
| Piecewise definitions | `cases`, `dcases` |
| Aligned derivations | `aligned`, with `&` and `\\` |
| Arrays with rules | `array` with `\hline` and column rules |
| Delimiters that grow | `\left( ... \right)`, `\middle\|`, `\big`, `\Big`, `\bigg`, `\Bigg` |
| Braces and stacks | `\underbrace`, `\overbrace`, `\overset`, `\stackrel` |
| Boxes and color | `\boxed`, `\textcolor{red}{x}`, `\color` |
| Spacing | `\,`, `\;`, `\quad`, `\qquad`, `\phantom` |

```markdown
$$ A = \begin{pmatrix} a & b \\ c & d \end{pmatrix}, \qquad \det A = ad - bc $$

$$ |x| = \begin{cases} x & \text{if } x \geq 0 \\ -x & \text{otherwise} \end{cases} $$

$$ \begin{aligned} (x + y)^2 &= (x + y)(x + y) \\ &= x^2 + 2xy + y^2 \end{aligned} $$
```

More examples with their Markdown:

- [Inline and display math](https://legivel.com/examples/latex-math/inline-display-math.md?ref=skill)
- [Matrices, cases and aligned equations](https://legivel.com/examples/latex-math/matrices-aligned-equations.md?ref=skill)
- [Physics equations](https://legivel.com/examples/latex-math/physics-equations.md?ref=skill)
- [Statistics and machine learning](https://legivel.com/examples/latex-math/statistics-machine-learning.md?ref=skill)
- [Chemistry equations](https://legivel.com/examples/latex-math/chemistry-equations.md?ref=skill)

## Where math works

Formulas work in paragraphs, headings, lists, tables, quotes and footnotes.

## Math in an accessible PDF

- In an accessible PDF, each formula also carries its MathML. Screen readers that read MathML get the structure of the formula.
- This is automatic. An accessible PDF with formulas reports the warning `mathml_enabled`. Nothing is wrong.
- With `mathml: false`, an accessible PDF with formulas does not claim PDF/UA-2.
- See [standards-seals.md](standards-seals.md).

## Rules

- In a JSON request, each backslash of the LaTeX is doubled: `"markdown": "$\\frac{a}{b}$"`. A Markdown file sent as `text/markdown` or through `scripts/render.py` needs no doubling.
- With `features.math: false`, formulas stay as their source text.
- legivel takes Markdown with formulas in LaTeX notation. It does not take a LaTeX document.

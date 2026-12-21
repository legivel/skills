# Diagrams and charts

Read this file when the document needs a diagram or a chart.

Source: [What renders, diagrams and charts](https://legivel.com/docs/markdown.md?ref=skill). Live examples: [diagrams](https://legivel.com/examples/mermaid-diagrams?ref=skill), [charts](https://legivel.com/examples/mermaid-charts?ref=skill).

## Contents

- [How a diagram is written](#how-a-diagram-is-written)
- [The 33 kinds](#the-33-kinds)
- [Short fences for the less common kinds](#short-fences-for-the-less-common-kinds)
- [Chart settings](#chart-settings)
- [A page for each diagram](#a-page-for-each-diagram)
- [Descriptions for screen readers](#descriptions-for-screen-readers)
- [Rules](#rules)

## How a diagram is written

Write a fenced block with the language `mermaid`. The first line of the block selects the kind. legivel draws the diagram as vector art at that place, scaled into the text column.

````markdown
```mermaid
flowchart LR
  A[Order received] --> B{In stock?}
  B -->|yes| C[Ship]
  B -->|no| D[Order from supplier]
```
````

## The 33 kinds

Each kind has a live example with its full Markdown. The address is `https://legivel.com/examples/<example>.md?ref=skill`. Read the example before you write a kind that you do not know well.

Flow and structure:

| First line | Draws | Example |
| --- | --- | --- |
| `flowchart` (or `graph`) | A flowchart | `mermaid-diagrams/flowchart` |
| `swimlane` | A flow across lanes | `mermaid-diagrams/swimlane-diagram` |
| `block` | A block diagram | `mermaid-diagrams/block-diagram` |
| `architecture` | An architecture diagram | `mermaid-diagrams/architecture-diagram` |
| `agentflow` | The flow of an AI agent | `mermaid-diagrams/agent-flow-diagram` |

Software:

| First line | Draws | Example |
| --- | --- | --- |
| `sequenceDiagram` | A sequence diagram | `mermaid-diagrams/sequence-diagram` |
| `zenuml` | A sequence diagram in ZenUML notation | `mermaid-diagrams/zenuml-sequence-diagram` |
| `classDiagram` | A class diagram | `mermaid-diagrams/class-diagram` |
| `stateDiagram` (or `stateDiagram-v2`) | A state diagram | `mermaid-diagrams/state-diagram` |
| `erDiagram` | An entity relationship diagram | `mermaid-diagrams/er-diagram` |
| `C4Context` | A C4 diagram. Also `C4Container`, `C4Component`, `C4Dynamic`, `C4Deployment` | `mermaid-diagrams/c4-diagram` |
| `requirementDiagram` | A requirement diagram | `mermaid-diagrams/requirement-diagram` |
| `packet` | A packet layout | `mermaid-diagrams/packet-diagram` |
| `gitGraph` | A git history | `mermaid-diagrams/git-graph` |
| `usecase` | A use case diagram | `mermaid-diagrams/use-case-diagram` |
| `eventmodeling` | An event model | `mermaid-diagrams/event-model` |
| `railroad` | A railroad diagram of a grammar. Write `railroad-abnf`, `railroad-ebnf` or `railroad-peg` | `mermaid-diagrams/railroad-diagram` |

Planning and analysis:

| First line | Draws | Example |
| --- | --- | --- |
| `gantt` | A Gantt chart | `mermaid-diagrams/gantt-chart` |
| `timeline` | A timeline | `mermaid-diagrams/timeline` |
| `journey` | A user journey | `mermaid-diagrams/user-journey` |
| `kanban` | A kanban board | `mermaid-diagrams/kanban-board` |
| `mindmap` | A mind map | `mermaid-diagrams/mindmap` |
| `treeView` | A tree of folders and files | `mermaid-diagrams/tree-view` |
| `ishikawa` | A fishbone diagram | `mermaid-diagrams/fishbone-diagram` |
| `cynefin` | A Cynefin framework | `mermaid-diagrams/cynefin-framework` |
| `wardley` | A Wardley map | `mermaid-diagrams/wardley-map` |

Charts:

| First line | Draws | Example |
| --- | --- | --- |
| `pie` | A pie chart | `mermaid-charts/pie-chart` |
| `xychart` | A bar chart, a line chart or both | `mermaid-charts/bar-line-chart` |
| `quadrantChart` | A quadrant chart | `mermaid-charts/quadrant-chart` |
| `radar` | A radar chart | `mermaid-charts/radar-chart` |
| `sankey` | A Sankey diagram | `mermaid-charts/sankey-diagram` |
| `treemap` | A treemap | `mermaid-charts/treemap` |
| `venn` | A Venn diagram | `mermaid-diagrams/venn-diagram` |

## Short fences for the less common kinds

These fences are shortened from the live examples.

````markdown
```mermaid
pie showData title Electricity by source (TWh)
    "Wind" : 142
    "Hydro" : 96
    "Solar" : 71
```

```mermaid
xychart
    title "Rainfall (mm)"
    x-axis [Jan, Feb, Mar, Apr]
    y-axis "Rainfall (mm)" 0 --> 160
    bar [112, 88, 74, 62]
    line [48, 52, 64, 76]
```

```mermaid
swimlane
    subgraph gp[Family doctor]
        Exam[Examine patient] --> Refer[Write referral]
    end
    subgraph admin[Clinic office]
        Send[Send referral]
    end
    Refer --> Send
```

```mermaid
treeView
    museum-extension/
        01-contract/
            contract-signed.pdf
        README.txt
```

```mermaid
ishikawa
    Late deliveries
    People
        Two drivers on leave in August
    Process
        Routes planned once a day
```

```mermaid
venn
    title Skills across the roles
    set Eng["Data engineering"]
    set Ana["Analytics"]
    union Eng,Ana["SQL modeling"]
```

```mermaid
sankey

Applications,Screening,240
Screening,Declined at screening,130
Screening,First interview,110
```

```mermaid
railroad-abnf
    title Booking reference
    reference = route "-" date ;
    route = 3ALPHA ;
    date = 6DIGIT ;
```
````

## Chart settings

- A pie chart takes the colors `pie1` to `pie12`. `primaryColor` does not change the color of a pie.
- A bar or line chart (`xychart`) takes `width`, `height` and `plotColorPalette`.
- Set them under `config:` in the front matter of the fence, or in an `%%{init: ...}%%` line. `plotColorPalette` is read from the front matter of the fence only.

````markdown
```mermaid
---
config:
  xyChart:
    showDataLabel: true
---
xychart
    title "Boardings, million"
    x-axis ["Line 1", "Line 2", "Line 3"]
    y-axis "Million boardings" 0 --> 5
    bar [4.6, 3.9, 2.4]
```
````

## A page for each diagram

A very wide diagram is hard to read in the text column. Send `features.mermaid_appendix: true` for such a document.

- Each diagram gets a page of its own after the body of the document.
- The page is an A size from A4 to A0, landscape or portrait, whichever fits the diagram at its natural scale.
- In the text, the fence leaves a link to that page. The page has a link back.
- Each diagram is a bookmark in the PDF outline. Give each diagram a `title`. A diagram without a title is named after its kind.

`mermaid_appendix` is a request switch. It is off unless you send `true`.

## Descriptions for screen readers

An accessible PDF carries a description of each diagram in words. Write it in the diagram:

````markdown
```mermaid
flowchart LR
  accTitle: Meter reading flow
  accDescr: Readings go from the meter to the bill, through a check when they look wrong.
  A[Meter] --> B{Check} --> C[Bill]
```
````

Without `accTitle`, `accDescr` or a `title`, the description names the kind of diagram and lists its labels.

## Rules

- A fence that does not parse prints as a code block. The document still renders, and the render uses a document. Check the PDF, or the page count, after a render with a new kind of diagram.
- Keep a diagram small enough to read in the text column. For a wide diagram, use `mermaid_appendix`.
- With `features.mermaid: false`, every fence prints as code.
- A diagram is vector art. It stays sharp at any zoom.

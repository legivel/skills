---
title: Monthly operations report, March 2026
author: Operations office
language: en-US
---

# Monthly operations report, March 2026

Report period
: 1 March to 31 March 2026

Status
: Final. This report is produced from the same data each month.

[TOC]

## 1. Executive summary

March was a better month than February on every measure in this report.

The network ran 140,200 of 141,100 scheduled journeys, which is 99.4 percent and above the 98.5 percent the regulator requires. Of those, 94.6 percent arrived within three minutes of the timetable, up from 93.9 percent.

## 2. Metrics

| Measure | February | March | Change | Target |
|---------|---------:|------:|-------:|-------:|
| Scheduled journeys run | 99.0 % | 99.4 % | +0.4 pt | 98.5 % or more |
| Journeys within 3 minutes | 93.9 % | 94.6 % | +0.7 pt | 93.0 % or more |
| Boardings (million) | 12.4 | 13.1 | +5.6 % | |
| Complaints opened | 3,210 | 2,980 | -7.2 % | 3,200 or fewer |

Each measure is defined at the end of this report[^defs]. Percentage point changes are written as *pt*.

## 3. Punctuality

A journey is on time when it arrives at its final stop within three minutes of the timetable.

```mermaid
flowchart LR
  run([141,100 journeys scheduled]) --> ran{Journey ran}
  ran -->|no, 900| cancel[Cancelled: 0.6 %]
  ran -->|yes, 140,200| time{Within 3 minutes}
  time -->|yes, 132,600| ontime([On time: 94.6 %])
  time -->|no, 7,600| late[Late: 5.4 %]
```

The punctuality index the board tracks weights late journeys by how late they were:

$$ P = 1 - \frac{1}{N} \sum_{i=1}^{N} \min\!\left( 1, \frac{\max(0, d_i - 3)}{12} \right) $$

where $d_i$ is the delay of journey $i$ in minutes. For March, $P = 0.971$, against $0.966$ in February.

## 4. Boardings by line

```mermaid
---
config:
  xyChart:
    showDataLabel: true
---
xychart
    title "Boardings in March 2026, million"
    x-axis ["Line 1", "Line 2", "Line 3", "Tram A", "Tram B"]
    y-axis "Million boardings" 0 --> 5
    bar [4.6, 3.9, 2.4, 1.3, 0.9]
```

## 5. Sign-off

| Role | Date |
|------|------|
| Regulatory reporting manager, prepared | 13 April 2026 |
| Director of operations, approved | 15 April 2026 |

[^defs]: Scheduled journeys run: journeys that completed their route, as a share of the timetable. Within 3 minutes: arrival at the final stop no more than 3 minutes after the timetable. Boardings: validations at gates and on vehicles, with interchanges counted once.

*All organizations in the sample documents are invented. Names and figures are illustrative.*

---
name: charts
description: How to choose and draw charts and key figures so that the answer is seen at a glance. Read it before you draw any chart or table of numbers.
---
# One chart, one answer

Write the answer in a sentence first: "Most goes on food, and it grows every month". The chart's heading is that sentence, not "Expenses 2026". Then choose the form:
- One number that matters: the number itself, big, with a comparison next to it.
- Comparing things: horizontal bars, sorted from the largest. Names fit, and lengths compare easily.
- Change over time: a line, up to four of them. Few points: columns.
- Parts of a whole: one stacked bar, or a ring for two or three parts. Never a pie with eight slices.
- A relation between two numbers: dots.
- Exact values to look up: a table, numbers aligned to the right.

Honesty:
- Bars start from zero. A line may start higher, but then the axis says so.
- No second vertical axis, no 3D. Show gaps in the data as gaps.
- Put the unit, the period and the source under the chart.

Drawing in SVG or HTML, no libraries:
- Write values and names directly at the marks instead of a separate legend, if there are four or fewer series.
- One strong color for what the sentence is about, grey for the rest. Different series also differ in something besides color.
- Thin, pale guide lines, at most five. Round labels such as 0, 50, 100.
- Numbers follow the habits of the language: use Intl.NumberFormat with the page's language.
- On the phone, the chart gets new proportions and fewer labels, not smaller letters.
- Give the picture role="img" with the answer as its name, and the same data as a table in a details element.

If values can be clicked or touched, the value appears near the finger and is reachable with the keyboard.

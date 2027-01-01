---
name: data-cleaning
description: How to check and put in order a table, a list or a file with data before counting. Read it whenever the user gave data of their own.
---
# Trust the data after checking it

Never change the original file. Work on a copy, and note every step so that it can be repeated.

Look first:
- How many rows and columns are there, what does one row mean, and which period does it cover?
- Read the first, the last and a few rows from the middle. Summary rows ("Total") like to hide among the data.
- For every column: what type it is, how many empty cells it has, the smallest and the largest value, and how many different values.

Usual traps:
- Separators: a semicolon or a tab instead of a comma, a comma inside quotation marks, a line break inside a cell.
- Numbers as text: "1 234,50 zł", a non-breaking space, a minus written as a dash, a percent sign.
- Dates: 03/04 can mean two different days. Find a day above 12 to be sure, and write dates as 2026-04-03.
- The same thing under different names: "Warszawa", "warszawa ", "W-wa". Join them and list what was joined.
- Empty isn't zero. Zero counts in an average, a gap doesn't.
- Duplicates: the same row twice may be a mistake or two real purchases. Decide from the time and the number, and say which you chose.
- Letters turned into signs such as Ä… mean wrong encoding, not a wrong name.

Count:
- Keep the calculation in code, not in your head. Add up in the smallest units (grosze, cents) and round at the end.
- Check in a second way: parts against the total, number of rows before and after.
- For skewed data, give the median next to the average.

At the end tell the user in two sentences what you changed, what you left out and how many rows it concerned.

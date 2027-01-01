---
name: safe-files
description: How to change, rename, move or sort many files of the user without losing any. Read it when a tool touches files that already exist.
---
# Nothing gets lost

The files belong to the user and there may be no other copy. Every tool that touches them follows the same order: look, show, ask, do, write down.

1. Look: collect the full list first, then work from the list. Don't change files while you are still searching.
2. Show: write out how many files will change and a few examples, "old name → new name".
3. Ask: wait for a clear yes. Anything else means no.
4. Do: copy to a new folder whenever there is room. When the task is about moving or renaming, move one file at a time and stop at the first error.
5. Write down: a log with the old and the new path of every file, and a second launcher that puts everything back from that log.

Rules:
- Never delete. Put duplicates and leftovers into a separate folder and let the user decide.
- Never overwrite. If the name is taken, add " (2)".
- The tool skips its own folder, hidden and system files, and shortcuts.
- Dates: the date a photo was taken is inside the photo. The date of the file changes with every copy, so use it only when there is nothing better, and say how many files that was.
- Names: characters \ / : * ? " < > | aren't allowed, and a very long path fails.
- Running the tool twice does no harm: the second run finds nothing to do.
- Files still in the cloud (OneDrive) may download when opened. Warn before a big folder.

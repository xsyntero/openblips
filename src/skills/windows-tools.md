---
name: windows-tools
description: How to make a small tool that a person without technical knowledge starts on Windows with a double click. Read it before you write a script or a program.
---
# A tool that starts with a double click

Choose the language by what is already on the computer, not by habit. Windows PowerShell 5.1 is always there. Python or Node only when `Get-Command python` (or `node`) finds it and it clearly makes the job easier.

Files:
- One launcher with a clear name in the language of the user, ending in `.cmd`. It is the only thing to click.
- The script next to it, a short `.txt` with instructions, and a folder with example data.

Launcher (plain ASCII letters only, also in the file name it calls):

    @echo off
    chcp 65001 >nul
    powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tool.ps1" %*
    pause

Files dropped on the launcher arrive in `%*`, so dragging a file onto it can be the whole interface.

Traps of PowerShell 5.1:
- It reads a `.ps1` without a byte order mark as an old encoding, and letters such as ą or é turn into garbage. After writing the script, save it once with the mark: `$t = Get-Content -Raw -Encoding UTF8 tool.ps1; Set-Content -Encoding UTF8 tool.ps1 -Value $t`.
- No `&&`, no `??`, no `? :`.
- `Import-Csv` needs `-Delimiter ';'` for tables from Excel in many European countries. Excel opens a CSV correctly when it is saved with `-Encoding UTF8`.
- Use `-LiteralPath` for paths from the user: square brackets in names are common.
- Start with `$ErrorActionPreference = 'Stop'` and one try/catch around everything, so that an error ends with a sentence and not with red text.

How it talks:
- First line: what the tool will do. Last line: what it did, with numbers, and where the result is.
- Errors say what to do: "I can't find the photos folder. Put the tool next to it and start again."
- A longer job shows progress every few seconds.

Try it:
- Add a switch such as `-Test` that runs on the example data without questions and without waiting for a key. Run that, then look at the files it made. Run it with `powershell -NoProfile -ExecutionPolicy Bypass -File .\tool.ps1 -Test` or `cmd /c "Launcher.cmd"`, one short command at a time. Long commands that open files through .NET, start consoles with other options or delete things make the app stop and ask the user.
- Try an empty folder, a file name with spaces and Polish letters, and running it twice in a row.

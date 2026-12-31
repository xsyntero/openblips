; Instalator domyślnie kilka razy uruchamia PowerShell, żeby sprawdzić, czy aplikacja jest zamknięta. To ok. 8 sekund przy każdej aktualizacji.
; Tu od razu bierzemy jego własny drugi sposób (tasklist i taskkill), przewidziany dla komputerów bez PowerShella.
!include "getProcessInfo.nsh"
Var pid
!macro customCheckAppRunning
  Var /GLOBAL IsPowerShellAvailable
  StrCpy $IsPowerShellAvailable 1
  !insertmacro _CHECK_APP_RUNNING
!macroend

; By default the installer starts PowerShell several times to check whether the app is closed. That takes about 8 seconds with every update.
; Here we go straight to its own second way (tasklist and taskkill), meant for computers without PowerShell.
!include "getProcessInfo.nsh"
Var pid
!macro customCheckAppRunning
  Var /GLOBAL IsPowerShellAvailable
  StrCpy $IsPowerShellAvailable 1
  !insertmacro _CHECK_APP_RUNNING
!macroend

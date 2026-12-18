' =====================================================
' Al Ahly Momkn UAT Portal — Silent Background Runner
' Runs PowerShell backend completely hidden (zero cmd windows)
' =====================================================

Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

strScriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
strPsScript = strScriptDir & "\serve.ps1"

' Check if port 8787 is already in use
' Run PowerShell server hidden (0 = invisible)
strCommand = "powershell.exe -NonInteractive -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & strPsScript & """"
WshShell.Run strCommand, 0, False

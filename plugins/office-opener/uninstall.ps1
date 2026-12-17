param(
  [string]$Workspace = ""
)

$ErrorActionPreference = "Stop"
$PluginName = "office-opener"

if ($Workspace -ne "") {
  $ResolvedWorkspace = (Resolve-Path $Workspace).Path
  $TargetDir = Join-Path $ResolvedWorkspace ".agents\plugins\$PluginName"
} else {
  $TargetDir = Join-Path $env:USERPROFILE ".gemini\config\plugins\$PluginName"
}

if (Test-Path $TargetDir) {
  Remove-Item -Recurse -Force $TargetDir
  Write-Host "Removed $TargetDir"
} else {
  Write-Host "Plugin not found at $TargetDir (nothing to remove)."
}

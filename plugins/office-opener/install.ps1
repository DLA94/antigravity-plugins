param(
  [string]$Workspace = ""
)

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PluginName = "office-opener"

if ($Workspace -ne "") {
  $ResolvedWorkspace = (Resolve-Path $Workspace).Path
  $TargetDir = Join-Path $ResolvedWorkspace ".agents\plugins\$PluginName"
} else {
  $TargetDir = Join-Path $env:USERPROFILE ".gemini\config\plugins\$PluginName"
}

$NodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $NodeCmd) {
  Write-Error "[office-opener] Node.js (>= 18) was not found in PATH. Install it from https://nodejs.org and re-run."
  exit 1
}

$NodeVersion = (& node -v).Trim()
$Major = [int]($NodeVersion.TrimStart("v").Split(".")[0])
if ($Major -lt 18) {
  Write-Error "[office-opener] Node.js >= 18 is required (found $NodeVersion)."
  exit 1
}

$ServerCjs = Join-Path $ScriptDir "dist\server.cjs"
$AppHtml = Join-Path $ScriptDir "dist\app.html"
if (-not (Test-Path $ServerCjs) -or -not (Test-Path $AppHtml)) {
  Write-Error "[office-opener] dist\server.cjs or dist\app.html not found in $ScriptDir."
  exit 1
}

New-Item -ItemType Directory -Force -Path (Join-Path $TargetDir "dist") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $TargetDir "rules") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $TargetDir "assets") | Out-Null

Copy-Item (Join-Path $ScriptDir "plugin.json") (Join-Path $TargetDir "plugin.json") -Force
Copy-Item (Join-Path $ScriptDir "mcp_config.json") (Join-Path $TargetDir "mcp_config.json") -Force
Copy-Item $ServerCjs (Join-Path $TargetDir "dist\server.cjs") -Force
Copy-Item $AppHtml (Join-Path $TargetDir "dist\app.html") -Force
Copy-Item (Join-Path $ScriptDir "rules\AGENTS.md") (Join-Path $TargetDir "rules\AGENTS.md") -Force
Copy-Item (Join-Path $ScriptDir "assets\logo.svg") (Join-Path $TargetDir "assets\logo.svg") -Force
if (Test-Path (Join-Path $ScriptDir "README.md")) {
  Copy-Item (Join-Path $ScriptDir "README.md") (Join-Path $TargetDir "README.md") -Force
}
if (Test-Path (Join-Path $ScriptDir "README.zh-CN.md")) {
  Copy-Item (Join-Path $ScriptDir "README.zh-CN.md") (Join-Path $TargetDir "README.zh-CN.md") -Force
}
if (Test-Path (Join-Path $ScriptDir "LICENSE")) {
  Copy-Item (Join-Path $ScriptDir "LICENSE") (Join-Path $TargetDir "LICENSE") -Force
}

Write-Host "Installed office-opener to: $TargetDir"
Write-Host "Node.js detected: $($NodeCmd.Source) ($NodeVersion)"
Write-Host ""
Write-Host "Next steps:"
Write-Host "  1. The plugin is enabled by default and ready for your next Antigravity turn."
Write-Host "  2. If it does not appear immediately in Settings -> Plugins, refresh or restart Antigravity."

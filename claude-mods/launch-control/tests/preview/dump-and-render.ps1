# Draws every tab through the real Claude Code test engine and turns the trees into preview.html:
#   powershell -File claude-mods/launch-control/tests/preview/dump-and-render.ps1
# Then serve the folder (any static server) and open preview.html#wide:scenes?theme=dark ... see render.mjs.
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$mod = (Resolve-Path (Join-Path $here "..\..")).Path
$claude = Get-ChildItem "$env:LOCALAPPDATA\Claude-Data\*\claude-code\*\*\claude.exe" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1 -ExpandProperty FullName
if (-not $claude) { throw "No claude.exe found under $env:LOCALAPPDATA\Claude-Data" }
# The live snapshot, so the real scenes can be drawn as well as the fixture's.
$repo = (Resolve-Path (Join-Path $mod "..\..")).Path
$realJson = (& node (Join-Path $repo "tools\launch-control\lc.mjs") snapshot) -join "`n"
[IO.File]::WriteAllText((Join-Path $mod "tests\fixtures\real-snapshot.ts"), "export const REAL: any = $realJson`n", (New-Object System.Text.UTF8Encoding($false)))
$temp = Join-Path $here "dump.test.ts"
Copy-Item (Join-Path $here "dump.preview.ts") $temp -Force
try {
  Set-Location $mod
  $out = & $claude plugin test 2>&1 | Out-String -Width 4000000
} finally {
  Remove-Item $temp -Force -ErrorAction SilentlyContinue
  Set-Location $repo
}
[IO.File]::WriteAllText((Join-Path $here "trees.out.txt"), $out, (New-Object System.Text.UTF8Encoding($false)))
node (Join-Path $here "render.mjs")
($out -split "`n" | Where-Object { $_ -match "^\(fail\)|^ [0-9]+ (pass|fail)" }) -join "`n"

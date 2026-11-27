$ErrorActionPreference = 'Stop'
$node = 'C:/Program Files/nodejs/node.exe'
$output = Join-Path $PSScriptRoot 'v5-coupling-optimization'
function Invoke-Analysis($script, [string[]]$arguments) {
    & $node (Join-Path $PSScriptRoot $script) @arguments | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "$script failed for $arguments" }
}

$baseline = 'rcwa-c5-baseline-p300'
$candidate = 'rcwa-c5-bias-xp05-yp10'
foreach ($name in @("$baseline-m29","$baseline-m33","$baseline-m37",
    "$candidate-m33","$candidate-m37",'rcwa-c25-baseline-p300-m33','rcwa-c25-bias-xp05-yp10-m33')) {
    Invoke-Analysis 'analyze-v5-bases.cjs' @($name)
    $check = Get-Content (Join-Path $output "$name-analysis.json") -Raw | ConvertFrom-Json
    if (-not $check.acceptance.energyWithin2percent -or -not $check.acceptance.superpositionWithin1eMinus6) {
        throw "Energy or source consistency check failed for $name"
    }
}
Invoke-Analysis 'check-v5-convergence.cjs' @("$baseline-m29","$baseline-m33",'harmonic')
Invoke-Analysis 'check-v5-convergence.cjs' @("$baseline-m33","$baseline-m37",'harmonic')
Invoke-Analysis 'check-v5-convergence.cjs' @("$candidate-m33","$candidate-m37",'harmonic')
Invoke-Analysis 'check-v5-convergence.cjs' @("$baseline-m33",'rcwa-c25-baseline-p300-m33','auxiliary-grid')
Invoke-Analysis 'check-v5-convergence.cjs' @("$candidate-m33",'rcwa-c25-bias-xp05-yp10-m33','auxiliary-grid')
Invoke-Analysis 'report-v5-comparison.cjs' @("$baseline-m37","$candidate-m37")
$visual = 'C:/Users/User/.codex/visualizations/2026/11/14/01a1d912-e20c-7d41-9b89-e2891ed79707/mpg-v5-channel-comparison.html'
& $node (Join-Path $PSScriptRoot 'build-v5-visual.cjs') $visual
if ($LASTEXITCODE -ne 0) { throw 'Visualization interaction check failed' }
& (Join-Path $PSScriptRoot 'package-v5.ps1')

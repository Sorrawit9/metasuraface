param([int]$Order = 41)
$ErrorActionPreference = 'Stop'
$node = 'C:/Program Files/nodejs/node.exe'
$source = Join-Path $PSScriptRoot 'v5-coupling-optimization'
$previous = if ($Order -eq 37) { 33 } else { 37 }
$caseNames = @('baseline-p300','bias-xp05-yp10')
function Run-Node($script, [string[]]$parameters) {
    & $node (Join-Path $PSScriptRoot $script) @parameters
    if ($LASTEXITCODE -ne 0) { throw "$script failed" }
}
foreach ($name in $caseNames) {
    $fine = "rcwa-c5-$name-m$Order"
    $coarse = "rcwa-c5-$name-m$previous"
    Run-Node 'analyze-v5-bases.cjs' @($fine) | Out-Null
    Run-Node 'check-v5-convergence.cjs' @($coarse,$fine,'harmonic') | Out-Null
}
Run-Node 'audit-v5.cjs' @([string]$Order)
Run-Node 'write-v5-audit.cjs' @([string]$Order)
$package = Join-Path (Split-Path $PSScriptRoot) "MPG-V5-Audit-M$Order"
$evidence = Join-Path $package 'v5-coupling-optimization'
New-Item -ItemType Directory -Path $evidence -Force | Out-Null
Copy-Item -LiteralPath (Join-Path $source 'V5-DETAILED-AUDIT-TH.md') -Destination $package
$items = @("v5-detailed-audit-m$Order.json",'V5-pillar-dimensions.csv','c5-bias-xp05-yp10-RESEARCH.gds',
    'c5-bias-xp05-yp10-geometry-checks.json','REPRODUCE.md')
foreach ($item in $items) { Copy-Item -LiteralPath (Join-Path $source $item) -Destination $evidence }
foreach ($name in $caseNames) {
    Copy-Item -LiteralPath (Join-Path $source "c5-$name-proposal.json") -Destination $evidence
    foreach ($m in @(33,37,$Order) | Select-Object -Unique) {
        $files = Get-ChildItem -LiteralPath $source -File -Filter "rcwa-c5-$name-m$m-*"
        if ($files.Count -ne 7) { throw "Expected seven artifacts for $name M$m" }
        $files | Copy-Item -Destination $evidence
    }
    Copy-Item -LiteralPath (Join-Path $source "convergence-c5-$name-m$previous-to-c5-$name-m$Order.json") -Destination $evidence
}
foreach ($name in @('audit-v5.cjs','write-v5-audit.cjs','v5-optics.cjs','mpg-math.cjs','modal-stokes.cjs',
    'analyze-v5-bases.cjs','check-v5-convergence.cjs','mpg_rcwa.m','mpg_normal_projection.m','mpg_harmonic_frame.m','run_rcwa_v5.m')) {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $name) -Destination $package
}
if ($Order -eq 41) {
    foreach ($name in @('rcwa-circle-m41-audit-job.json','rcwa-circle-m41-audit.log')) {
        Copy-Item -LiteralPath (Join-Path $source $name) -Destination $evidence
    }
}
Compress-Archive -LiteralPath $package -DestinationPath "$package.zip" -Force
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::OpenRead("$package.zip")
try {
    foreach ($name in @('V5-DETAILED-AUDIT-TH.md',"v5-detailed-audit-m$Order.json","rcwa-c5-bias-xp05-yp10-m$Order-s3.csv")) {
        if (-not ($zip.Entries | Where-Object { $_.Name -eq $name -and $_.Length -gt 0 })) { throw "Archive missing $name" }
    }
    Write-Output "Verified ZIP with $($zip.Entries.Count) files."
} finally { $zip.Dispose() }

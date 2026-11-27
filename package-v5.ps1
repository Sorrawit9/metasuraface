$ErrorActionPreference = 'Stop'
$project = $PSScriptRoot
$output = Join-Path $project 'v5-coupling-optimization'
$bundle = Join-Path (Split-Path $project) 'MPG-V5-Research'
$evidence = Join-Path $bundle 'v5-coupling-optimization'
New-Item -ItemType Directory -Path $evidence -Force | Out-Null

foreach ($name in @('START-HERE-TH-V5.md','REPRODUCE.md')) {
    Copy-Item -LiteralPath (Join-Path $output $name) -Destination $bundle
}
$sources = @('mpg_rcwa.m','mpg_normal_projection.m','mpg_harmonic_frame.m','run_rcwa_v5.m',
    'test_mpg_rcwa.m','test_mpg_circular.m','test_mpg_direct.m','test_mpg_harmonic_frame.m',
    'mpg-math.cjs','modal-stokes.cjs','v5-optics.cjs','analyze-v5-bases.cjs',
    'check-v5-convergence.cjs','report-v5-comparison.cjs','export-v5-layout.cjs')
foreach ($name in $sources) { Copy-Item -LiteralPath (Join-Path $project $name) -Destination $bundle }

$required = @('V5-pillar-dimensions.csv','c5-bias-xp05-yp10-RESEARCH.gds','c5-bias-xp05-yp10-layout.svg',
    'c5-bias-xp05-yp10-geometry-checks.json','baseline-refined160-analysis.json',
    'baseline-refined160-incident-analysis.json','control-validation.json','unit-reference-finer.csv',
    'ranked-normal-grid.json','ranked-direct-candidates.json','ranked-angle-trials.json',
    'v5-matched-comparison.json','rcwa-circle-candidate-job.json','rcwa-circle-baseline-job.json',
    'rcwa-circle-frame-check-job.json')
foreach ($name in $required) { Copy-Item -LiteralPath (Join-Path $output $name) -Destination $evidence }

$patterns = @('c5-*-proposal.json','c25-*-proposal.json','rcwa-c5-*-m3*-*','rcwa-c25-*-m33-*',
    'convergence-c5-*.json','rcwa-circle-*.log')
foreach ($pattern in $patterns) {
    Get-ChildItem -LiteralPath $output -File -Filter $pattern | Copy-Item -Destination $evidence
}
$zip = "$bundle.zip"
Compress-Archive -LiteralPath $bundle -DestinationPath $zip -Force
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [System.IO.Compression.ZipFile]::OpenRead($zip)
try {
    foreach ($name in @('START-HERE-TH-V5.md','V5-pillar-dimensions.csv','c5-bias-xp05-yp10-RESEARCH.gds',
        'rcwa-c5-bias-xp05-yp10-m37-s3.csv','mpg_rcwa.m')) {
        if (-not ($archive.Entries | Where-Object { $_.Name -eq $name -and $_.Length -gt 0 })) {
            throw "Archive missing $name"
        }
    }
    Write-Output "Archive checked: $($archive.Entries.Count) files"
} finally { $archive.Dispose() }
Get-Item -LiteralPath $zip | Select-Object FullName,Length

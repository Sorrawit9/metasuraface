Add-Type -AssemblyName System.Drawing
$design = Get-Content -LiteralPath (Join-Path $PSScriptRoot '..\..\results\v1-seed\design-result.json') -Raw | ConvertFrom-Json
$bitmap = New-Object System.Drawing.Bitmap 1400,850
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.Clear([System.Drawing.Color]::FromArgb(246,247,249))
$ink = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(25,40,56))
$font = New-Object System.Drawing.Font 'Arial',13
$heading = New-Object System.Drawing.Font 'Arial',20,([System.Drawing.FontStyle]::Bold)
$subheading = New-Object System.Drawing.Font 'Arial',16
$graphics.DrawString('Four-channel MPG - first numerical design',$heading,$ink,40,25)
$graphics.DrawString('460.7 nm | 4.29 um repeat | 12 x 12 ideal birefringent sites',$font,$ink,40,68)
$panels = @(
    @{Left=45; Key='phaseXRad'; Title='Phase along local axis 1'; Maximum=2*[Math]::PI},
    @{Left=395; Key='phaseYRad'; Title='Phase along local axis 2'; Maximum=2*[Math]::PI},
    @{Left=745; Key='axisAngleRad'; Title='Local axis orientation'; Maximum=[Math]::PI}
)
foreach ($panel in $panels) {
    $graphics.DrawString($panel.Title,$subheading,$ink,$panel.Left,105)
    foreach ($site in $design.phaseMap) {
        $fraction = $site.($panel.Key)/$panel.Maximum
        $red = [int](35 + 205*$fraction)
        $blue = [int](220 - 185*$fraction)
        $green = [int](80 + 65*[Math]::Sin([Math]::PI*$fraction))
        $brush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb($red,$green,$blue))
        $graphics.FillRectangle($brush,[int]($panel.Left+25*$site.column),[int](145+25*$site.row),25,25)
        $brush.Dispose()
    }
    $label = if ($panel.Key -eq 'axisAngleRad') {'Blue 0 degrees -> red 180 degrees'} else {'Blue 0 radians -> red 2*pi radians'}
    $graphics.DrawString($label,$font,$ink,$panel.Left,460)
}
$graphics.DrawString('Selected diffraction orders',$subheading,$ink,45,510)
$pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::LightGray),1
$graphics.DrawLine($pen,85,675,385,675)
$graphics.DrawLine($pen,235,550,235,800)
$spotBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(35,106,157))
for ($index=0; $index -lt 4; $index++) {
    $metric=$design.metrics[$index]
    $x=235+130*$metric.order[0]
    $y=675-100*$metric.order[1]
    $graphics.FillEllipse($spotBrush,[int]($x-22),[int]($y-22),44,44)
    $graphics.DrawString([string]($index+1),$font,[System.Drawing.Brushes]::White,($x-6),($y-10))
    $graphics.DrawString(('{0:F2}%' -f (100*$metric.efficiencyUnpolarized)),$font,$ink,($x-28),($y+28))
}
$graphics.DrawString(('Selected power: {0:F2}%' -f (100*$design.totalSelectedEfficiency)),$heading,$ink,485,540)
$graphics.DrawString('Ideal monochromatic normal-incidence model',$subheading,$ink,485,590)
$graphics.DrawString(('First-order angle in air: {0:F2} degrees' -f $design.diffractionAngleDegrees),$font,$ink,485,635)
$graphics.DrawString('A proposed 10 mm lens places the spots 1.08 mm from the center.',$font,$ink,485,670)
$graphics.DrawString('Phase maps specify optical behavior. Pillar dimensions remain to be designed.',$font,$ink,485,725)
$graphics.DrawString('Material loss, pillar coupling and solar imaging are unverified.',$font,$ink,485,760)
$bitmap.Save((Join-Path $PSScriptRoot '..\..\figures\design-overview.png'),[System.Drawing.Imaging.ImageFormat]::Png)
$graphics.Dispose()
$bitmap.Dispose()
$font.Dispose()
$heading.Dispose()
$subheading.Dispose()
$ink.Dispose()
$pen.Dispose()
$spotBrush.Dispose()

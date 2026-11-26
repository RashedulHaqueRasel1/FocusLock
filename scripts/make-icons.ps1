# Draws the app icons (a focus ring around a lock) into assets/. Run from anywhere.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$assets = Join-Path (Split-Path $PSScriptRoot -Parent) 'assets'

function Get-Color([string]$hex) { [Drawing.ColorTranslator]::FromHtml($hex) }

function New-RoundedPath([single]$x, [single]$y, [single]$w, [single]$h, [single]$r) {
  $path = New-Object Drawing.Drawing2D.GraphicsPath
  $d = 2 * $r
  $path.AddArc($x, $y, $d, $d, 180, 90)
  $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  $path
}

function Add-Background($g, [int]$size) {
  $rect = New-Object Drawing.Rectangle 0, 0, $size, $size
  $brush = New-Object Drawing.Drawing2D.LinearGradientBrush $rect, (Get-Color '#5B7CFA'), (Get-Color '#171B52'), 60
  $g.FillRectangle($brush, $rect)
  $brush.Dispose()
}

# $d is the outer diameter of the ring. $cut is the colour of the keyhole; $null punches it out.
function Add-Symbol($g, [int]$size, [single]$d, $cut) {
  $c = $size / 2
  $white = Get-Color '#FFFFFF'

  $stroke = $d * 0.085
  $r = ($d - $stroke) / 2
  $faint = New-Object Drawing.Pen ([Drawing.Color]::FromArgb(70, 255, 255, 255)), $stroke
  $g.DrawEllipse($faint, $c - $r, $c - $r, 2 * $r, 2 * $r)
  $ring = New-Object Drawing.Pen $white, $stroke
  $ring.StartCap = 'Round'
  $ring.EndCap = 'Round'
  $g.DrawArc($ring, $c - $r, $c - $r, 2 * $r, 2 * $r, -90, 270)

  $bodyW = $d * 0.40
  $bodyH = $d * 0.29
  $bodyY = $c - $d * 0.045
  $shackleW = $d * 0.24
  $shackleTop = $bodyY - $d * 0.19
  $pen = New-Object Drawing.Pen $white, ($d * 0.06)
  $shackle = New-Object Drawing.Drawing2D.GraphicsPath
  $shackle.AddLine([single]($c - $shackleW / 2), [single]($bodyY + 2), [single]($c - $shackleW / 2), [single]($shackleTop + $shackleW / 2))
  $shackle.AddArc([single]($c - $shackleW / 2), [single]$shackleTop, [single]$shackleW, [single]$shackleW, 180, 180)
  $shackle.AddLine([single]($c + $shackleW / 2), [single]($shackleTop + $shackleW / 2), [single]($c + $shackleW / 2), [single]($bodyY + 2))
  $g.DrawPath($pen, $shackle)

  $body = New-RoundedPath ($c - $bodyW / 2) $bodyY $bodyW $bodyH ($d * 0.065)
  $g.FillPath((New-Object Drawing.SolidBrush $white), $body)

  if ($null -eq $cut) {
    $g.CompositingMode = 'SourceCopy'
    $cut = [Drawing.Color]::Transparent
  }
  $hole = New-Object Drawing.SolidBrush $cut
  $dot = $d * 0.08
  $dotY = $bodyY + $bodyH * 0.22
  $g.FillEllipse($hole, $c - $dot / 2, $dotY, $dot, $dot)
  $slot = New-RoundedPath ($c - $d * 0.018) ($dotY + $dot * 0.6) ($d * 0.036) ($bodyH * 0.38) ($d * 0.015)
  $g.FillPath($hole, $slot)
  $g.CompositingMode = 'SourceOver'
}

function Save-Icon([string]$name, [int]$size, [scriptblock]$draw) {
  $bitmap = New-Object Drawing.Bitmap $size, $size, ([Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [Drawing.Graphics]::FromImage($bitmap)
  $g.SmoothingMode = 'AntiAlias'
  $g.PixelOffsetMode = 'HighQuality'
  & $draw $g $size
  $g.Dispose()
  $bitmap.Save((Join-Path $assets $name), [Drawing.Imaging.ImageFormat]::Png)
  $bitmap.Dispose()
}

$keyhole = Get-Color '#34429F'
Save-Icon 'icon.png' 1024 { param($g, $s) Add-Background $g $s; Add-Symbol $g $s ($s * 0.64) $keyhole }
# Android crops adaptive icons, so the symbol stays inside the middle 60%.
Save-Icon 'android-icon-background.png' 512 { param($g, $s) Add-Background $g $s }
Save-Icon 'android-icon-foreground.png' 512 { param($g, $s) Add-Symbol $g $s ($s * 0.48) $keyhole }
Save-Icon 'android-icon-monochrome.png' 432 { param($g, $s) Add-Symbol $g $s ($s * 0.48) $null }

# Tab bar icons: plain white shapes on a 96 px canvas, tinted by the app.
New-Item -ItemType Directory -Force (Join-Path $assets 'tabs') | Out-Null
$white = New-Object Drawing.SolidBrush (Get-Color '#FFFFFF')

function New-Stroke([single]$width) {
  $pen = New-Object Drawing.Pen (Get-Color '#FFFFFF'), $width
  $pen.StartCap = 'Round'
  $pen.EndCap = 'Round'
  $pen.LineJoin = 'Round'
  $pen
}

Save-Icon 'tabs/focus.png' 96 {
  param($g, $s)
  $g.DrawEllipse((New-Stroke 9), 12, 12, 72, 72)
  $g.FillEllipse($white, 34, 34, 28, 28)
}

Save-Icon 'tabs/dashboard.png' 96 {
  param($g, $s)
  foreach ($bar in @(@(10, 46), @(38, 10), @(66, 30))) {
    $g.FillPath($white, (New-RoundedPath $bar[0] $bar[1] 20 (86 - $bar[1]) 7))
  }
}

# A trophy: cup, two handles, stem and base.
Save-Icon 'tabs/awards.png' 96 {
  param($g, $s)
  $cup = New-Object Drawing.Drawing2D.GraphicsPath
  $cup.AddLine(26, 10, 70, 10)
  $cup.AddLine(70, 10, 70, 34)
  $cup.AddArc(26, 12, 44, 44, 0, 180)
  $cup.CloseFigure()
  $g.FillPath($white, $cup)
  $handle = New-Stroke 7
  $g.DrawArc($handle, 11, 17, 30, 28, 90, 180)
  $g.DrawArc($handle, 55, 17, 30, 28, 270, 180)
  $g.FillRectangle($white, 43, 52, 10, 22)
  $g.FillPath($white, (New-RoundedPath 28 72 40 14 6))
}

# A gear: eight teeth around a disc with a hole in the middle.
Save-Icon 'tabs/settings.png' 96 {
  param($g, $s)
  $points = New-Object 'Collections.Generic.List[Drawing.PointF]'
  for ($tooth = 0; $tooth -lt 8; $tooth++) {
    foreach ($corner in @(@(-15, 31), @(-9, 41), @(9, 41), @(15, 31))) {
      $angle = ($tooth * 45 + $corner[0]) * [Math]::PI / 180
      $points.Add((New-Object Drawing.PointF ([single](48 + $corner[1] * [Math]::Cos($angle))), ([single](48 + $corner[1] * [Math]::Sin($angle)))))
    }
  }
  $g.FillPolygon($white, $points.ToArray())
  $g.DrawPolygon((New-Stroke 4), $points.ToArray())
  $g.CompositingMode = 'SourceCopy'
  $g.FillEllipse((New-Object Drawing.SolidBrush ([Drawing.Color]::Transparent)), 34, 34, 28, 28)
  $g.CompositingMode = 'SourceOver'
}

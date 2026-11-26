# Draws the README banner and download button into assets/readme/. Rerun after a version change.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$root = Split-Path $PSScriptRoot -Parent
$out = Join-Path $root 'assets/readme'
New-Item -ItemType Directory -Force $out | Out-Null
$version = (Get-Content (Join-Path $root 'app.json') -Raw | ConvertFrom-Json).expo.version
$dot = [string][char]0x00B7

function Get-Color([string]$hex, [int]$alpha = 255) {
  $c = [Drawing.ColorTranslator]::FromHtml($hex)
  [Drawing.Color]::FromArgb($alpha, $c.R, $c.G, $c.B)
}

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

function New-Font([single]$size, [string]$family = 'Segoe UI') {
  New-Object Drawing.Font $family, $size, ([Drawing.FontStyle]::Regular), ([Drawing.GraphicsUnit]::Pixel)
}

$centered = New-Object Drawing.StringFormat
$centered.Alignment = 'Center'
$centered.LineAlignment = 'Center'

function Write-Centered($g, [string]$text, $font, [string]$color, [single]$x, [single]$y, [single]$w, [single]$h) {
  $brush = New-Object Drawing.SolidBrush (Get-Color $color)
  $g.DrawString($text, $font, $brush, (New-Object Drawing.RectangleF $x, $y, $w, $h), $centered)
  $brush.Dispose()
}

function Add-Glow($g, [single]$cx, [single]$cy, [single]$radius, [string]$hex, [int]$alpha) {
  $path = New-Object Drawing.Drawing2D.GraphicsPath
  $path.AddEllipse($cx - $radius, $cy - $radius, 2 * $radius, 2 * $radius)
  $brush = New-Object Drawing.Drawing2D.PathGradientBrush $path
  $brush.CenterColor = Get-Color $hex $alpha
  $brush.SurroundColors = [Drawing.Color[]]@((Get-Color $hex 0))
  $g.FillPath($brush, $path)
  $brush.Dispose()
}

function Save-Image([string]$name, [int]$w, [int]$h, [scriptblock]$draw) {
  $bitmap = New-Object Drawing.Bitmap $w, $h, ([Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [Drawing.Graphics]::FromImage($bitmap)
  $g.SmoothingMode = 'AntiAlias'
  $g.InterpolationMode = 'HighQualityBicubic'
  $g.PixelOffsetMode = 'HighQuality'
  $g.TextRenderingHint = 'AntiAliasGridFit'
  & $draw $g $w $h
  $g.Dispose()
  $bitmap.Save((Join-Path $out $name), [Drawing.Imaging.ImageFormat]::Png)
  $bitmap.Dispose()
}

Save-Image 'banner.png' 1280 600 {
  param($g, $w, $h)
  $card = New-RoundedPath 0 0 $w $h 36
  $g.SetClip($card)
  $rect = New-Object Drawing.Rectangle 0, 0, $w, $h
  $g.FillRectangle((New-Object Drawing.Drawing2D.LinearGradientBrush $rect, (Get-Color '#171D4A'), (Get-Color '#070A14'), 90), $rect)
  Add-Glow $g 640 70 520 '#5B7CFA' 95
  Add-Glow $g 1180 560 420 '#2DBEE6' 45
  Add-Glow $g 90 520 360 '#8B6CFF' 45

  $icon = [Drawing.Image]::FromFile((Join-Path $root 'assets/icon.png'))
  $frame = New-RoundedPath 576 50 128 128 32
  $g.SetClip($frame)
  $g.DrawImage($icon, 576, 50, 128, 128)
  $g.SetClip($card)
  $g.DrawPath((New-Object Drawing.Pen (Get-Color '#FFFFFF' 50), 2), $frame)
  $icon.Dispose()

  Write-Centered $g 'Focus Lock' (New-Font 76 'Segoe UI Semibold') '#FFFFFF' 0 192 $w 100
  Write-Centered $g 'Less distraction. More focus. Better habits.' (New-Font 36 'Segoe UI Semibold') '#9DB0FF' 0 296 $w 54
  Write-Centered $g 'Built for people who want to take control of their time.' (New-Font 25) '#A7B1CE' 0 354 $w 40
  Write-Centered $g 'Lock distracting apps for a set time and stay focused on what matters.' (New-Font 25) '#A7B1CE' 0 392 $w 40

  $labels = 'Android', 'Offline', 'No Account', 'No Ads', 'No Tracking'
  $font = New-Font 22 'Segoe UI Semibold'
  $widths = foreach ($label in $labels) { [single]($g.MeasureString($label, $font).Width + 44) }
  $gap = 16
  $x = ($w - (($widths | Measure-Object -Sum).Sum + $gap * ($labels.Count - 1))) / 2
  for ($i = 0; $i -lt $labels.Count; $i++) {
    $pill = New-RoundedPath $x 476 $widths[$i] 52 26
    $g.FillPath((New-Object Drawing.SolidBrush (Get-Color '#FFFFFF' 20)), $pill)
    $g.DrawPath((New-Object Drawing.Pen (Get-Color '#FFFFFF' 45), 1.5), $pill)
    Write-Centered $g $labels[$i] $font '#E3E8FF' $x 476 $widths[$i] 51
    $x += $widths[$i] + $gap
  }
}

# Transparent around the button, so it suits both the light and the dark GitHub theme.
Save-Image 'download.png' 1280 150 {
  param($g, $w, $h)
  $button = New-RoundedPath 360 12 560 126 63
  $rect = New-Object Drawing.Rectangle 360, 12, 560, 126
  $g.FillPath((New-Object Drawing.Drawing2D.LinearGradientBrush $rect, (Get-Color '#6D5DF6'), (Get-Color '#3F73F0'), 0), $button)

  $pen = New-Object Drawing.Pen (Get-Color '#FFFFFF'), 6
  $pen.StartCap = 'Round'
  $pen.EndCap = 'Round'
  $pen.LineJoin = 'Round'
  $g.DrawLine($pen, 432, 52, 432, 88)
  $g.DrawLines($pen, [Drawing.PointF[]]@((New-Object Drawing.PointF 417, 74), (New-Object Drawing.PointF 432, 89), (New-Object Drawing.PointF 447, 74)))
  $g.DrawLine($pen, 415, 102, 449, 102)

  Write-Centered $g 'Download Focus Lock' (New-Font 36 'Segoe UI Semibold') '#FFFFFF' 460 30 430 52
  Write-Centered $g "APK  $dot  Version $version  $dot  ~31 MB  $dot  Android 7.0+" (New-Font 19) '#DCE2FF' 460 82 430 34
}

Get-ChildItem $out | ForEach-Object { "{0}  {1} KB" -f $_.Name, [math]::Round($_.Length / 1KB) }

# Stickman Rivals - Single-File HTML Builder
# Combines src/template.html, src/css/*.css, src/html/body.html, src/js/*.js,
# and base64-embeds all referenced .glb 3D models and logo images into index.html.

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$srcDir = Join-Path $root 'src'
$outPath = Join-Path $root 'index.html'
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

Write-Host 'Building Stickman Rivals single-file index.html...' -ForegroundColor Cyan

# 1. Read template and body HTML
$template = [System.IO.File]::ReadAllText((Join-Path $srcDir 'template.html'), [System.Text.Encoding]::UTF8)
$bodyHtml = [System.IO.File]::ReadAllText((Join-Path $srcDir 'html\body.html'), [System.Text.Encoding]::UTF8)

# 2. Concatenate CSS files in sorted order
$cssFiles = Get-ChildItem (Join-Path $srcDir 'css') -Filter '*.css' | Sort-Object Name
$cssParts = foreach ($f in $cssFiles) {
    [System.IO.File]::ReadAllText($f.FullName, [System.Text.Encoding]::UTF8)
}
$allCss = $cssParts -join "`r`n"

# 3. Concatenate JS files in sorted order
$jsFiles = Get-ChildItem (Join-Path $srcDir 'js') -Filter '*.js' | Sort-Object Name
$jsParts = foreach ($f in $jsFiles) {
    [System.IO.File]::ReadAllText($f.FullName, [System.Text.Encoding]::UTF8)
}
$allJs = $jsParts -join "`r`n"

# 4. Find all referenced assets/models/*.glb paths and base64-embed them
$glbMatches = [regex]::Matches($allJs, 'assets/models/[A-Za-z0-9._-]+\.glb')
$glbPaths = $glbMatches | ForEach-Object { $_.Value } | Sort-Object -Unique
$sbModels = New-Object System.Text.StringBuilder
[void]$sbModels.AppendLine('        const EMBEDDED_GLB_MODELS = {')
$embeddedModelCount = 0
$embeddedModelBytes = 0
foreach ($relUrl in $glbPaths) {
    $diskPath = Join-Path $root ($relUrl -replace '/', '\')
    if (Test-Path $diskPath -PathType Leaf) {
        $bytes = [System.IO.File]::ReadAllBytes($diskPath)
        $b64 = [System.Convert]::ToBase64String($bytes)
        [void]$sbModels.AppendLine("            '$relUrl': '$b64',")
        $embeddedModelCount++
        $embeddedModelBytes += $bytes.Length
    } else {
        Write-Warning "Referenced model not found on disk: $relUrl"
    }
}
[void]$sbModels.Append('        };')
$embeddedModelsJs = $sbModels.ToString()

# 5. Assemble single HTML file
$html = $template.Replace('/* {{CSS}} */', $allCss)
$html = $html.Replace('<!-- {{BODY_HTML}} -->', $bodyHtml)
$html = $html.Replace('// {{EMBEDDED_MODELS}}', $embeddedModelsJs)
$html = $html.Replace('// {{JS}}', $allJs)

# 6. Base64-inline logo images so the single HTML file needs zero external image files
$logoMap = @{
    'assets/logos/sr-logo.jpg'   = 'image/jpeg'
    'assets/logos/sr-logo-s.png' = 'image/png'
    'assets/logos/sr-logo-r.png' = 'image/png'
}
$embeddedLogoCount = 0
foreach ($relLogo in $logoMap.Keys) {
    $diskLogo = Join-Path $root ($relLogo -replace '/', '\')
    if (Test-Path $diskLogo -PathType Leaf) {
        $bytes = [System.IO.File]::ReadAllBytes($diskLogo)
        $b64 = [System.Convert]::ToBase64String($bytes)
        $mime = $logoMap[$relLogo]
        $dataUri = "data:$mime;base64,$b64"
        if ($html.Contains($relLogo)) {
            $html = $html.Replace($relLogo, $dataUri)
            $embeddedLogoCount++
        }
    }
}

# 7. Write index.html
[System.IO.File]::WriteAllText($outPath, $html, $utf8NoBom)

$outSizeMB = [math]::Round(((Get-Item $outPath).Length / 1MB), 2)
$rawModelKB = [math]::Round(($embeddedModelBytes / 1KB), 1)
Write-Host "Build complete! -> $outPath" -ForegroundColor Green
Write-Host "  CSS modules:     $($cssFiles.Count)"
Write-Host "  JS modules:      $($jsFiles.Count)"
Write-Host "  Embedded models: $embeddedModelCount ($rawModelKB KB raw .glb -> base64)"
Write-Host "  Embedded logos:  $embeddedLogoCount (base64 data URIs)"
Write-Host "  Final size:      $outSizeMB MB (single standalone HTML file)"

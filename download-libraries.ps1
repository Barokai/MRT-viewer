# Download MRT DICOM Viewer Libraries - PowerShell Script
# For Windows users
# Usage: .\download-libraries.ps1

param(
    [string]$LibDir = ".\lib"
)

Write-Host "╔════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║   MRT DICOM Viewer - Library Download Script               ║" -ForegroundColor Cyan
Write-Host "║   Windows PowerShell Version                               ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# Create lib directory if it doesn't exist
if (-not (Test-Path $LibDir)) {
    Write-Host "📁 Creating directory: $LibDir" -ForegroundColor Yellow
    New-Item -ItemType Directory -Path $LibDir -Force | Out-Null
}

# Define libraries to download
$libraries = @(
    @{
        Name = "Cornerstone.js"
        File = "cornerstone.min.js"
        Url = "https://unpkg.com/cornerstone-core@2.6.1/dist/cornerstone.js"
        Size = "390 KB"
        Description = "Core DICOM rendering engine"
        Required = $true
    },
    @{
        Name = "DICOM Parser"
        File = "dicom-parser.min.js"
        Url = "https://unpkg.com/dicom-parser@1.8.3/dist/dicomParser.min.js"
        Size = "159 KB"
        Description = "DICOM file header parsing"
        Required = $true
    },
    @{
        Name = "DICOM Image Loader"
        File = "cornerstoneDICOMImageLoader.min.js"
        Url = ""
        Size = "Included"
        Description = "Minimal stub (already included in repo)"
        Required = $false
    }
)

$successCount = 0
$failCount = 0

# Download each library
foreach ($lib in $libraries) {
    Write-Host "📥 $($lib.Name)" -ForegroundColor Green
    Write-Host "   File: $($lib.File)" -ForegroundColor Gray
    Write-Host "   Size: $($lib.Size)" -ForegroundColor Gray
    
    # Skip if not required (image loader is included)
    if (-not $lib.Required) {
        Write-Host "   Status: ✅ Already included" -ForegroundColor Green
        Write-Host ""
        continue
    }
    
    Write-Host "   URL: $($lib.Url)" -ForegroundColor DarkGray
    
    $outputPath = Join-Path $LibDir $lib.File
    
    try {
        # Download the file
        $progressPreference = 'SilentlyContinue'  # Suppress progress bar
        Invoke-WebRequest -Uri $lib.Url -OutFile $outputPath -ErrorAction Stop
        
        # Verify file was created and has content
        $fileInfo = Get-Item $outputPath
        if ($fileInfo.Length -gt 0) {
            Write-Host "   ✅ Downloaded successfully" -ForegroundColor Green
            Write-Host "   Size: $('{0:N0}' -f $fileInfo.Length) bytes" -ForegroundColor Green
            $successCount++
        } else {
            Write-Host "   ❌ File is empty!" -ForegroundColor Red
            $failCount++
        }
    } catch {
        Write-Host "   ❌ Download failed!" -ForegroundColor Red
        Write-Host "   Error: $($_.Exception.Message)" -ForegroundColor Red
        $failCount++
    }
    
    Write-Host ""
}

# Summary
Write-Host "╔════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║   Download Summary                                         ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""
Write-Host "✅ Successful: $successCount" -ForegroundColor Green
Write-Host "❌ Failed: $failCount" -ForegroundColor $(if ($failCount -gt 0) { "Red" } else { "Green" })
Write-Host ""

# Verify total size
$totalSize = 0
foreach ($file in Get-ChildItem -Path $LibDir -Filter "*.js") {
    $totalSize += $file.Length
}

Write-Host "📊 Total size in $($LibDir): $('{0:N0}' -f $totalSize) bytes ($('{0:N2}' -f ($totalSize / 1MB)) MB)" -ForegroundColor Cyan
Write-Host ""

if ($failCount -eq 0) {
    Write-Host "✨ All libraries downloaded successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor Yellow
    Write-Host "1. Copy Source/SERIES to web/SERIES (or create symlink)" -ForegroundColor White
    Write-Host "2. Open web/index.html in your browser" -ForegroundColor White
    Write-Host "3. Or run: python -m http.server 8000" -ForegroundColor White
    Write-Host ""
} else {
    Write-Host "⚠️  Some downloads failed. Please:" -ForegroundColor Yellow
    Write-Host "1. Check your internet connection" -ForegroundColor White
    Write-Host "2. Check that URLs are accessible" -ForegroundColor White
    Write-Host "3. Try again or download manually from:" -ForegroundColor White
    Write-Host "   See lib/README.md for manual download links" -ForegroundColor White
    Write-Host ""
}

Read-Host "Press Enter to exit"

# Download JPEG Lossless Decoder
$url = "https://unpkg.com/jpeg-lossless-decoder-js@2.1.2/release/lossless-min.js"
$output = "lib/jpeg-lossless-decoder.min.js"

Write-Host "Downloading JPEG Lossless Decoder..." -ForegroundColor Cyan
try {
    Invoke-WebRequest -Uri $url -OutFile $output -UseBasicParsing
    $size = (Get-Item $output).Length
    Write-Host "✓ Downloaded: $output ($size bytes)" -ForegroundColor Green
} catch {
    Write-Host "✗ Failed to download: $_" -ForegroundColor Red
    exit 1
}

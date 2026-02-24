#!/bin/bash
# Download MRT DICOM Viewer Libraries - Bash Script
# For Linux/Mac users
# Usage: bash download-libraries.sh
#   or: chmod +x download-libraries.sh && ./download-libraries.sh

set -e  # Exit on error

LIB_DIR="${1:-.}"

echo "╔════════════════════════════════════════════════════════════╗"
echo "║   MRT DICOM Viewer - Library Download Script               ║"
echo "║   Linux/Mac Bash Version                                   ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# Create lib directory if it doesn't exist
if [ ! -d "$LIB_DIR" ]; then
    echo "📁 Creating directory: $LIB_DIR"
    mkdir -p "$LIB_DIR"
fi

# Define libraries to download
declare -a LIBRARIES=(
    "Cornerstone.js|cornerstone.min.js|https://unpkg.com/cornerstone-core@2.6.1/dist/cornerstone.js|390 KB|Core DICOM rendering engine|true"
    "DICOM Parser|dicom-parser.min.js|https://unpkg.com/dicom-parser@1.8.3/dist/dicomParser.min.js|159 KB|DICOM file header parsing|true"
    "DICOM Image Loader|cornerstoneDICOMImageLoader.min.js||Included|Minimal stub (already included)|false"
)

SUCCESS_COUNT=0
FAIL_COUNT=0

# Download each library
for lib_entry in "${LIBRARIES[@]}"; do
    IFS='|' read -r NAME FILE URL SIZE DESC REQUIRED <<< "$lib_entry"
    
    echo "📥 $NAME"
    echo "   File: $FILE"
    echo "   Size: $SIZE"
    
    # Skip if not required (image loader is included)
    if [ "$REQUIRED" = "false" ]; then
        echo "   Status: ✅ Already included"
        echo ""
        continue
    fi
    
    OUTPUT_PATH="$LIB_DIR/$FILE"
    
    # Determine download command (curl or wget)
    if command -v curl &> /dev/null; then
        if curl -f -L -o "$OUTPUT_PATH" "$URL" 2>/dev/null; then
            FILE_SIZE=$(stat -f%z "$OUTPUT_PATH" 2>/dev/null || stat -c%s "$OUTPUT_PATH" 2>/dev/null)
            if [ $FILE_SIZE -gt 0 ]; then
                echo "   ✅ Downloaded successfully ($(numfmt --to=iec $FILE_SIZE 2>/dev/null || echo "${FILE_SIZE} bytes"))"
                ((SUCCESS_COUNT++))
            else
                echo "   ❌ File is empty!"
                ((FAIL_COUNT++))
            fi
        else
            echo "   ❌ Download failed!"
            ((FAIL_COUNT++))
        fi
    elif command -v wget &> /dev/null; then
        if wget -q -O "$OUTPUT_PATH" "$URL"; then
            FILE_SIZE=$(stat -f%z "$OUTPUT_PATH" 2>/dev/null || stat -c%s "$OUTPUT_PATH" 2>/dev/null)
            if [ $FILE_SIZE -gt 0 ]; then
                echo "   ✅ Downloaded successfully ($(numfmt --to=iec $FILE_SIZE 2>/dev/null || echo "${FILE_SIZE} bytes"))"
                ((SUCCESS_COUNT++))
            else
                echo "   ❌ File is empty!"
                ((FAIL_COUNT++))
            fi
        else
            echo "   ❌ Download failed!"
            ((FAIL_COUNT++))
        fi
    else
        echo "   ❌ Neither curl nor wget found. Please install one of them."
        ((FAIL_COUNT++))
    fi
    
    echo ""
done

# Summary
echo "╔════════════════════════════════════════════════════════════╗"
echo "║   Download Summary                                        ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""
echo "✅ Successful: $SUCCESS_COUNT"
echo "❌ Failed: $FAIL_COUNT"
echo ""

# Calculate total size
TOTAL_SIZE=0
if [ -d "$LIB_DIR" ]; then
    for file in "$LIB_DIR"/*.js; do
        if [ -f "$file" ]; then
            FILE_SIZE=$(stat -f%z "$file" 2>/dev/null || stat -c%s "$file" 2>/dev/null)
            TOTAL_SIZE=$((TOTAL_SIZE + FILE_SIZE))
        fi
    done
    echo "📊 Total size in $LIB_DIR: $TOTAL_SIZE bytes ($(echo "scale=2; $TOTAL_SIZE / 1024 / 1024" | bc) MB)"
fi

echo ""

if [ $FAIL_COUNT -eq 0 ]; then
    echo "✨ All libraries downloaded successfully!"
    echo ""
    echo "Next steps:"
    echo "1. Copy Source/SERIES to web/SERIES (or create symlink)"
    echo "2. Open web/index.html in your browser"
    echo "3. Or run: python -m http.server 8000"
    echo ""
else
    echo "⚠️  Some downloads failed. Please:"
    echo "1. Check your internet connection"
    echo "2. Check that URLs are accessible"
    echo "3. Try again or download manually from:"
    echo "   See lib/README.md for manual download links"
    echo ""
    exit 1
fi

# Library Installation Guide

The MRT DICOM Viewer requires the following JavaScript libraries for full DICOM rendering functionality.

## Required Libraries

### 1. Cornerstone.js v2.6.1 (Medical Image Viewer)

The core library for rendering medical images with GPU acceleration.

**Download:**

- Direct: <https://unpkg.com/cornerstone-core@2.6.1/dist/cornerstone.min.js>
- Release: <https://github.com/cornerstonejs/cornerstone/releases/tag/v2.6.1>

**Installation:**

1. Download `cornerstone.min.js` (~390 KB)
2. Place in `lib/cornerstone.min.js`

**PowerShell command:**
```powershell
Invoke-WebRequest -Uri "https://unpkg.com/cornerstone-core@2.6.1/dist/cornerstone.min.js" -OutFile "lib/cornerstone.min.js"
```

---

### 2. DICOM Parser v1.8.3

Parses DICOM file headers and extracts medical imaging data.

**Download:**

- Direct: <https://unpkg.com/dicom-parser@1.8.3/dist/dicomParser.min.js>
- Release: <https://github.com/cornerstonejs/dicomParser/releases/tag/v1.8.3>

**Installation:**

1. Download `dicomParser.min.js` (~159 KB)
2. Place in `lib/dicom-parser.min.js`

**PowerShell command:**
```powershell
Invoke-WebRequest -Uri "https://unpkg.com/dicom-parser@1.8.3/dist/dicomParser.min.js" -OutFile "lib/dicom-parser.min.js"
```

---

### 3. JPEG Lossless Decoder v2.1.2

Decodes JPEG Lossless compressed DICOM pixel data (Transfer Syntax 1.2.840.10008.1.2.4.70).

**Download:**

- Direct: <https://unpkg.com/jpeg-lossless-decoder-js@2.1.2/release/lossless-min.js>
- Release: <https://github.com/chafey/jpeg-lossless-decoder-js/releases/tag/v2.1.2>

**Installation:**

1. Download `lossless-min.js` (~14.7 KB)
2. Place in `lib/jpeg-lossless-decoder.min.js`

**PowerShell command:**
```powershell
Invoke-WebRequest -Uri "https://unpkg.com/jpeg-lossless-decoder-js@2.1.2/release/lossless-min.js" -OutFile "lib/jpeg-lossless-decoder.min.js"
```

---

## Quick Installation

### PowerShell (Windows)

```powershell
# Create lib directory if not exists
New-Item -ItemType Directory -Force -Path lib

# Download all libraries
Invoke-WebRequest -Uri "https://unpkg.com/cornerstone-core@2.6.1/dist/cornerstone.min.js" -OutFile "lib/cornerstone.min.js"
Invoke-WebRequest -Uri "https://unpkg.com/dicom-parser@1.8.3/dist/dicomParser.min.js" -OutFile "lib/dicom-parser.min.js"
Invoke-WebRequest -Uri "https://unpkg.com/jpeg-lossless-decoder-js@2.1.2/release/lossless-min.js" -OutFile "lib/jpeg-lossless-decoder.min.js"
```

### Bash (Linux/Mac)

```bash
# Create lib directory if not exists
mkdir -p lib

# Download all libraries
curl -o lib/cornerstone.min.js https://unpkg.com/cornerstone-core@2.6.1/dist/cornerstone.min.js
curl -o lib/dicom-parser.min.js https://unpkg.com/dicom-parser@1.8.3/dist/dicomParser.min.js
curl -o lib/jpeg-lossless-decoder.min.js https://unpkg.com/jpeg-lossless-decoder-js@2.1.2/release/lossless-min.js
```

---

## File Structure After Installation

```
lib/
├── cornerstone.min.js                (390 KB)
├── dicom-parser.min.js               (159 KB)
├── jpeg-lossless-decoder.min.js      (14.7 KB)
├── decoder-init.js                   (ES6 module wrapper)
├── cornerstoneDICOMImageLoader.min.js (stub file)
└── README.md                         (this file)
```

**Total library size:** ~564 KB

---

## Verification

After installation, test the viewer:

1. Start a static server (e.g. `npx http-server`) and open the page
2. Open browser console (F12 → Console tab)
3. You should see:
   - "Cornerstone initialized successfully"
4. Open a folder with DICOM files and click a series - images should display correctly


---

## Supported DICOM Formats

This viewer supports:

- **Uncompressed DICOM** (Implicit/Explicit VR Little Endian)
- **JPEG Lossless First-Order Prediction** (TS 1.2.840.10008.1.2.4.70)
- **8-bit and 16-bit grayscale** images
- **RGB color images** (converted to color display or grayscale)
- **Encapsulated pixel data** with proper fragment parsing

**Filtered out (non-displayable):**
- DICOM Structured Reports (SR) - Modality: SR
- Presentation States (PR) - Modality: PR
- Files without pixel data

---

## Troubleshooting

### Libraries Not Loading

1. **Check file sizes:**
   - cornerstone.min.js: ~390 KB
   - dicom-parser.min.js: ~159 KB
   - jpeg-lossless-decoder.min.js: ~14.7 KB

2. **Check console errors:** Open F12 Developer Tools → Console
3. **Verify file paths:** Ensure all files are in `lib/` directory
4. **Clear browser cache:** Hard refresh with Ctrl+Shift+R (or Cmd+Shift+R)

### Images Not Displaying

- **"No displayable DICOM images found"**: Check that the opened folder contains DICOM files
- **"Not a valid DICOM file"**: Ensure files start with DICM header at offset 128
- **"No pixel data found"**: File might be a Structured Report (SR) - these are automatically filtered
- **Compression errors**: Ensure jpeg-lossless-decoder.min.js is loaded correctly

### Performance Issues

- Total library size: ~564 KB (cached after first load)
- Large image series may take time to load
- Use Chrome or Edge for best performance (better Canvas rendering)

---

## Browser Compatibility

- **Chrome/Edge**: ✅ Recommended (best performance)
- **Firefox**: ✅ Fully supported
- **Safari**: ✅ Supported (may be slower)
- **IE11**: ❌ Not supported (requires ES6)

---

## Additional Resources

- **Cornerstone.js v2 Docs**: <https://github.com/cornerstonejs/cornerstone/tree/v2.6.1>
- **DICOM Parser**: <https://github.com/cornerstonejs/dicomParser>
- **JPEG Lossless Decoder**: <https://github.com/chafey/jpeg-lossless-decoder-js>
- **DICOM Standard**: <https://www.dicomstandard.org/>

---

## License Notes

All libraries are open source:

- **Cornerstone.js v2**: MIT License
- **DICOM Parser**: MIT License  
- **JPEG Lossless Decoder**: MIT License

See [LICENSES.md](LICENSES.md) for the full license texts.

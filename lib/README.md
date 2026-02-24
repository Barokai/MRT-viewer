# Library Installation Guide

The MRT DICOM Viewer requires the following JavaScript libraries for full DICOM rendering functionality.

## Required Libraries

### 1. Cornerstone.js (Medical Image Viewer)
The core library for rendering medical images with GPU acceleration.

**Download:**
- Official: https://github.com/cornerstonejs/cornerstone/releases
- Latest (v7.x): https://unpkg.com/cornerstone-core@7.0.0/dist/cornerstone.min.js

**Installation:**
1. Download `cornerstone.min.js`
2. Place in `web/lib/cornerstone.min.js`

**Alternative (CDN):**
Replace `<script src="lib/cornerstone.min.js"></script>` with:
```html
<script src="https://unpkg.com/cornerstone-core@7.0.0/dist/cornerstone.min.js"></script>
```

---

### 2. DICOM Parser
Parses DICOM file headers and extracts medical imaging data.

**Download:**
- Official: https://github.com/cornerstonejs/dicomParser/releases
- Latest (v1.8.x): https://unpkg.com/dicom-parser@1.8.3/dist/dicomParser.min.js

**Installation:**
1. Download `dicomParser.min.js`
2. Place in `web/lib/dicom-parser.min.js`

**Alternative (CDN):**
```html
<script src="https://unpkg.com/dicom-parser@1.8.3/dist/dicomParser.min.js"></script>
```

---

### 3. Cornerstone DICOM Image Loader
Bridges Cornerstone with DICOM files for rendering.

**Download:**
- Official: https://github.com/cornerstonejs/cornerstoneDICOMImageLoader/releases
- Latest (v4.x): https://unpkg.com/cornerstone-dicom-image-loader@4.2.2/dist/cornerstoneDICOMImageLoader.min.js

**Installation:**
1. Download `cornerstoneDICOMImageLoader.min.js`
2. Place in `web/lib/cornerstoneDICOMImageLoader.min.js`

**Alternative (CDN):**
```html
<script src="https://unpkg.com/cornerstone-dicom-image-loader@4.2.2/dist/cornerstoneDICOMImageLoader.min.js"></script>
```

---

## Installation Methods

### Option A: Manual Download and Local Storage (Recommended for offline deployment)

```bash
# Create lib directory if not exists
mkdir -p web/lib

# Download libraries using curl/wget
curl -o web/lib/cornerstone.min.js https://unpkg.com/cornerstone-core@7.0.0/dist/cornerstone.min.js
curl -o web/lib/dicom-parser.min.js https://unpkg.com/dicom-parser@1.8.3/dist/dicomParser.min.js
curl -o web/lib/cornerstoneDICOMImageLoader.min.js https://unpkg.com/cornerstone-dicom-image-loader@4.2.2/dist/cornerstoneDICOMImageLoader.min.js
```

Or download manually from the URLs above and place in `web/lib/`.

### Option B: Use CDN (Requires internet connection)

Edit `web/index.html` and replace the script tags:

```html
<!-- Remove or comment out local references -->
<!-- <script src="lib/cornerstone.min.js"></script> -->
<!-- <script src="lib/dicom-parser.min.js"></script> -->
<!-- <script src="lib/cornerstoneDICOMImageLoader.min.js"></script> -->

<!-- Add CDN references -->
<script src="https://unpkg.com/cornerstone-core@7.0.0/dist/cornerstone.min.js"></script>
<script src="https://unpkg.com/dicom-parser@1.8.3/dist/dicomParser.min.js"></script>
<script src="https://unpkg.com/cornerstone-dicom-image-loader@4.2.2/dist/cornerstoneDICOMImageLoader.min.js"></script>
```

### Option C: Using npm (For development)

```bash
cd web
npm init -y
npm install cornerstone-core dicom-parser cornerstone-dicom-image-loader

# Then build/bundle as needed
```

---

## File Structure After Installation

```
web/
├── lib/
│   ├── cornerstone.min.js                (250KB)
│   ├── dicom-parser.min.js               (80KB)
│   ├── cornerstoneDICOMImageLoader.min.js (150KB)
│   └── README.md                         (this file)
├── index.html
├── js/
│   ├── app.js
│   ├── dicom-loader.js
│   ├── dicom-utils.js
│   └── ui-manager.js
└── css/
    └── style.css
```

---

## Verification

After installation, you should see no errors in the browser console when loading the page.

Test the installation:
1. Open `web/index.html` in a modern web browser
2. Check the browser console (F12)
3. You should see messages like:
   - "Cornerstone initialized successfully"
   - "Scanning for series in: SERIES/"
   - Series should load and display

---

## Troubleshooting

### Libraries Not Loading
- **Check console errors**: Open F12 Developer Tools → Console tab
- **Verify file paths**: Ensure files are in correct locations
- **Check file sizes**: Libraries should not be empty stub files
- **CORS issues**: If using CDN, ensure your domain allows CORS

### Version Compatibility
- Cornerstone.js v7.x is recommended
- DICOM Parser v1.8.x+ 
- DICOM Image Loader v4.x+

Check compatibility at: https://github.com/cornerstonejs

### Performance Issues
- Libraries load ~480KB total (250+80+150)
- Browser caches these files automatically
- On slow connections, consider using a CDN with better distribution

---

## Additional Resources

- **Cornerstone.js Documentation**: https://cornerstonejs.org/
- **DICOM Standard**: https://www.dicomstandard.org/
- **Examples**: https://github.com/cornerstonejs/cornerstonejs-examples

---

## License Notes

All libraries are open source:
- **Cornerstone.js**: MIT License
- **DICOM Parser**: Apache 2.0
- **DICOM Image Loader**: Apache 2.0

See the respective repositories for full license texts.

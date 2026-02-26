# MRT DICOM Web Viewer

A standalone web-based DICOM medical image viewer with support for JPEG Lossless compression, RGB color images, and professional overlay display. View MRI/CT scans directly in the browser with no backend required.

## Features

- **JPEG Lossless Decompression**: Full support for compressed DICOM files (Transfer Syntax 1.2.840.10008.1.2.4.70)
- **RGB Image Support**: Proper handling of color DICOM images with per-channel windowing
- **Encapsulated Pixel Data**: Proper parsing of DICOM encapsulated format with fragment handling
- **Auto-Windowing**: Automatic window level/width calculation based on DICOM tags (0x00281050, 0x00281051) or data range
- **Fullscreen Mode**: Dedicated fullscreen viewer with zoom and pan controls
  - Mouse wheel zoom (desktop) / Pinch zoom (mobile)
  - Click-and-drag pan (desktop) / Touch-and-drag (mobile)
  - Keyboard shortcuts (F for fullscreen, ESC to exit, arrow keys to navigate)
- **DICOM Overlay Display**: Professional 4-corner text overlay with patient and image information
  - Toggleable on/off (checkbox control)
  - Scale-independent (overlay text stays readable when zoomed)
  - Based on Siemens MagicView configuration (pcmv.ini)
  - Displays: patient demographics, study info, series details, and technical data
- **Multi-Series Navigation**: Thumbnail grid view to browse image series
- **Window Adjustment**: Interactive sliders for manual window level/width control
- **Patient Metadata**: Automatic extraction and display of DICOM header information
- **About & Licenses Modal**: Built-in documentation with library licenses and usage instructions
- **Mobile Responsive**: Touch gestures (swipe navigation, pinch zoom)
- **Dark Mode UI**: Professional interface optimized for medical imaging
- **Pure Client-Side**: No server-side processing required

## Project Structure

```sh
├── index.html              # Main application
├── css/
│   └── style.css          # Styling and dark mode
├── js/
│   ├── app.js             # Application bootstrap
│   ├── dicom-loader.js    # DICOM file management
│   ├── dicom-utils.js     # DICOM parsing utilities
│   └── ui-manager.js      # UI rendering and events
├── lib/                    # Third-party libraries
│   ├── cornerstone.min.js              # Image rendering
│   ├── dicom-parser.min.js             # DICOM parsing
│   ├── jpeg-lossless-decoder.min.js    # JPEG decoder
│   └── decoder-init.js                 # Decoder initialization
└── SERIES/             # DICOM file storage (not in git)
    ├── 000001/
    ├── 000002/
    └── ...
```

## Installation & Deployment

### Option 1: Direct FTP Deployment

1. Clone/download the `web/` folder from this repository
2. Upload entire `web/` directory to your web server via FTP
3. Upload the `Source/SERIES/` folder to the same directory as `web/` (or link via FTP)
4. Access via: `http://your-server.com/web/index.html`

### Option 2: Local Testing

1. Download the repository
2. Copy `Source/SERIES/` into `web/SERIES/`
3. Open `web/index.html` in a modern web browser
4. Select a series from the thumbnail grid to start viewing

### Web Server Requirements

- Any standard web server (Apache, Nginx, IIS, etc.)
- **Important**: Ensure proper CORS headers if SERIES is in a different location:

  ```sh
  Access-Control-Allow-Origin: *
  Access-Control-Allow-Methods: GET
  ```

## Usage

### Desktop

- **Select Series**: Click a thumbnail in the left panel
- **Navigate Images**: Use scroll wheel or arrow keys (↑/↓)
- **Window Adjustment**: Use sliders to adjust brightness/contrast
- **Fullscreen**: Click fullscreen button or press F key
- **Zoom (fullscreen)**: Mouse wheel to zoom in/out
- **Pan (when zoomed)**: Click and drag to pan around image
- **DICOM Overlay**: Check "Show DICOM Overlay" to display patient/image information

### Tablet/Mobile

- **Select Series**: Tap a thumbnail
- **Navigate Images**: Swipe left/right or tap ← → buttons
- **Fullscreen**: Tap fullscreen button
- **Zoom (fullscreen)**: Pinch to zoom
- **Pan (when zoomed)**: Touch and drag to pan
- **DICOM Overlay**: Toggle checkbox in fullscreen footer

### Keyboard Shortcuts

- `F` - Enter fullscreen mode
- `ESC` - Exit fullscreen mode
- `↑/↓` or `←/→` - Navigate images
- `Home` - First image
- `End` - Last image

## Technical Details

### Libraries Used

- **Cornerstone.js v2.6.1**: Medical image rendering engine (MIT License)
- **dicom-parser v1.8.3**: DICOM binary file parsing (MIT License)
- **jpeg-lossless-decoder-js v2.1.2**: JPEG Lossless decompression (MIT License)

### DICOM Tag Format

The viewer uses the `x` prefix format for DICOM tags as required by dicom-parser:

- Example: `x00280010` (not `0x00280010`)
- Key tags:
  - `x00281050` - Window Center
  - `x00281051` - Window Width
  - `x00280010` - Rows
  - `x00280011` - Columns
  - `x00280100` - Bits Allocated
  - `x00080060` - Modality
  - `x00080008` - Image Type

### DICOM Overlay Configuration

The overlay display is inspired by Siemens MagicView's pcmv.ini configuration:

- **TOP LEFT**: Patient demographics (name, ID, birth date, sex, age)
- **BOTTOM LEFT**: Series information (modality, body part, description, slice location/thickness)
- **TOP RIGHT**: Study information (description, date/time, institution, station)
- **BOTTOM RIGHT**: Image technical data (dimensions, bit depth, image type, instance number)

### Browser Support

- Chrome/Chromium 60+
- Firefox 55+
- Safari 12+
- Edge 79+

### Debug Mode

For development and troubleshooting, enable debug mode to see detailed console logging:

**Enable via URL**:

```sh
http://your-server.com/web/?debug=true
```

**Enable via Console**:

```javascript
window.Debug.enable()   // Enable detailed logging
window.Debug.disable()  // Disable detailed logging
```

Debug mode provides:

- Detailed DICOM tag inspection
- Pixel data extraction diagnostics
- JPEG decompression step-by-step logs
- Dimension and windowing calculations
- Transfer syntax and compression info

See [DEVELOPMENT.md](DEVELOPMENT.md) for more details on debug logging.

### File Format

All image files in `SERIES/` directories should be standard DICOM files (DCM format). The viewer automatically:

1. Detects DICOM files in the SERIES folders
2. Extracts patient information from DICOM headers
3. Renders images using GPU-accelerated canvas rendering

## Configuration

### DICOM Tag Extraction

DICOM tags are extracted in `js/dicom-loader.js` using the `x` prefix format required by dicom-parser:

```javascript
const tags = {
  patientName: 'x00100010',
  patientID: 'x00100020',
  patientBirthDate: 'x00100030',
  // Window settings (correct tags in group 0028)
  windowCenter: 'x00281050',
  windowWidth: 'x00281051',
  // Image dimensions and bit depth
  rows: 'x00280010',
  columns: 'x00280011',
  bitsAllocated: 'x00280100',
  // Add more as needed
};
```

**Important**: Always use `x` prefix (e.g., `x00100010`), NOT `0x` prefix, as this is the format expected by dicom-parser library.

### Overlay Display

To customize which DICOM fields appear in the overlay, edit the `renderOverlay()` and `renderHtmlOverlay()` methods in `js/ui-manager.js`. The overlay is divided into four corners:

- TOP LEFT: Patient demographics
- BOTTOM LEFT: Series/acquisition details  
- TOP RIGHT: Study information
- BOTTOM RIGHT: Technical image data

### Display Settings

Modify `css/style.css` for:

- Color scheme and dark mode
- Font sizes and layouts
- Thumbnail sizes
- Button styles

## Troubleshooting

### Images Not Loading

1. Verify SERIES folder structure is present in `web/SERIES/`
2. Check browser console (F12) for CORS errors
3. Ensure files are standard DICOM format (not proprietary)
4. Check file permissions on the web server

### Slow Performance

1. Reduce number of image series if possible
2. Compress DICOM files (lossless recommended)
3. Enable browser caching on web server
4. Use a CDN for static assets

### Patient Info Not Displaying

1. Verify DICOM files contain standard headers
2. Check `dicom-parser.js` DICOM_TAGS configuration
3. Open browser console to see extraction errors

## Development Notes

### Adding Custom Features

The application is designed for easy customization:

1. **New DICOM Tags**: Add to `tags` object in `js/dicom-loader.js` using `x` prefix format (e.g., `x00100010`)
2. **Custom Styling**: Modify `css/style.css` with CSS variables
3. **Image Processing**: Extend `DicomLoader` class in `js/dicom-loader.js`
4. **UI Modifications**: Edit `js/ui-manager.js` for button/layout changes
5. **Overlay Fields**: Customize `renderOverlay()` and `renderHtmlOverlay()` methods to show different DICOM fields

**Important Note on DICOM Tags**:

- Always use `x` prefix format: `x00280010` (Rows)
- Never use `0x` prefix format: `0x00280010` ❌
- This is required by the dicom-parser library's element key format

### Reference Sources

- **Siemens MagicView (pcmv.ini)**: Overlay configuration and field mappings
- **DICOM Standard**: Tag definitions and encoding specifications
- **dicom-parser documentation**: Tag access methods and format requirements

### Building for Production

For minification (optional):

```bash
# Using npm
npm install
npm run build

# Or manually minify with online tools
```

## Performance Considerations

- **Large Datasets**: Each image file should be < 5MB for optimal performance
- **Memory Usage**: Browser typically handles up to 100 images per series
- **Bandwidth**: Calculate total size of SERIES folder before FTP upload
- **Caching**: Static files are cached by browsers; update version in HTML comments if changes made

## License

This viewer uses:

- **Cornerstone.js**: MIT License (<https://github.com/cornerstonejs/cornerstone>)
- **Cornerstone-DICOM-Parser**: Apache 2.0 (<https://github.com/cornerstonejs/cornerstoneDICOMParser>)

Check the `lib/` directory for full license texts.

## Support

For issues with:

- **DICOM Rendering**: Check Cornerstone.js documentation
- **DICOM Parsing**: Verify files are valid DICOM format with `dcminfo` utility
- **Deployment**: Consult your web server documentation
- **Browser Issues**: Update browser to latest version

## Changelog

### Version 2.0.1 (Current Release)

- **New**: Implemented debug logging system with enable/disable/toggle
- **New**: Added localStorage and query string support for debug mode (`?debug=true`)
- **Fixed**: Variable shadowing bug in ui-manager.js blocking global window access
- **Fixed**: All debug calls now use correct `window.Debug.*` API
- **Improved**: Clean production console (97+ console calls migrated to Debug API)
- **Docs**: Updated all documentation with correct Debug API usage

### Version 2.0 (Previous Release)

- **New**: Fullscreen mode with zoom and pan capabilities
- **New**: DICOM overlay display (4-corner text annotations)
- **New**: About & Licenses modal with library information
- **New**: RGB color image support with per-channel windowing
- **New**: Mobile touch gestures (swipe navigation, pinch zoom)
- **New**: Keyboard shortcuts for navigation and fullscreen
- **Fixed**: Corrected Window Center/Width DICOM tags (0x0028 group)
- **Fixed**: DICOM tag format changed to `x` prefix for dicom-parser compatibility
- **Improved**: Auto-windowing based on DICOM tags and actual data range
- **Improved**: Mobile responsive design with compact layouts

### Version 1.0 (Initial Release)

- DICOM file rendering and navigation
- Series thumbnail grid
- Patient information extraction
- Desktop and mobile responsiveness
- Dark mode interface

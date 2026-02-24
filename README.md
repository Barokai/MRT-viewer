# MRT DICOM Web Viewer

A standalone web-based DICOM medical image viewer with support for JPEG Lossless compression. View MRI/CT scans directly in the browser with no backend required.

## Features

- **JPEG Lossless Decompression**: Full support for compressed DICOM files (Transfer Syntax 1.2.840.10008.1.2.4.70)
- **Encapsulated Pixel Data**: Proper parsing of DICOM encapsulated format with fragment handling
- **Auto-Windowing**: Automatic window level/width calculation for optimal image display
- **Multi-Series Navigation**: Thumbnail grid view to browse image series
- **Window Adjustment**: Interactive sliders for manual window level/width control
- **Patient Metadata**: Automatic extraction and display of patient information
- **Responsive Design**: Works on desktop, tablet, and mobile devices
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
- **Zoom**: Use mouse wheel while hovering over image
- **Pan**: Click and drag on image

### Tablet/Mobile

- **Select Series**: Tap a thumbnail
- **Navigate Images**: Tap the ← → buttons or swipe
- **Zoom**: Pinch to zoom on image

## Technical Details

### Libraries Used

- **Cornerstone.js**: DICOM rendering engine
- **Cornerstone-DICOM-Parser**: DICOM file parsing
- **Vanilla JavaScript**: No framework dependencies for minimal footprint

### Browser Support

- Chrome/Chromium 60+
- Firefox 55+
- Safari 12+
- Edge 79+

### File Format

All image files in `SERIES/` directories should be standard DICOM files (DCM format). The viewer automatically:

1. Detects DICOM files in the SERIES folders
2. Extracts patient information from DICOM headers
3. Renders images using GPU-accelerated canvas rendering

## Configuration

### Patient Information Display

Edit `js/dicom-parser.js` to customize which DICOM tags are extracted and displayed:

```javascript
const DICOM_TAGS = {
  patientName: '0x00100010',
  patientID: '0x00100020',
  birthDate: '0x00100030',
  sex: '0x00100040',
  // Add more as needed
};
```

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

1. **New DICOM Tags**: Add to `DICOM_TAGS` in `js/dicom-parser.js`
2. **Custom Styling**: Modify `css/style.css` with CSS variables
3. **Image Processing**: Extend `DicomLoader` class in `js/dicom-loader.js`
4. **UI Modifications**: Edit `js/ui-manager.js` for button/layout changes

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

### Version 1.0 (Initial Release)

- DICOM file rendering and navigation
- Series thumbnail grid
- Patient information extraction
- Desktop and mobile responsiveness
- Dark mode interface

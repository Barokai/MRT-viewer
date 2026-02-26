# Development Guidelines

This document contains best practices, lessons learned, and guidelines for developing and maintaining the MRT DICOM Viewer.

> **Note**: This document is paired with `.github/copilot-instructions.md` (focused Copilot guidelines). When updating project guidelines, keep both files in sync - significant changes should be reflected in both documents.

## Documentation Rules

- **Do NOT create non-essential markdown files** (no summary files, change logs, etc.)
- **Follow markdown linting rules** (proper heading hierarchy, no trailing spaces, fenced code blocks)
- Only create/update documentation files when explicitly requested or when updating existing docs
- Keep documentation concise and focused

## Table of Contents

- [Debug Mode](#debug-mode)
- [Code Philosophy](#code-philosophy)
- [DICOM Tag Handling](#dicom-tag-handling)
- [Documentation Updates](#documentation-updates)
- [Development Best Practices](#development-best-practices)
- [Debugging Strategies](#debugging-strategies)
- [Common Pitfalls](#common-pitfalls)

## Debug Mode

### Overview

The viewer includes a comprehensive debug logging system that keeps production console output clean while providing detailed diagnostics when needed.

### Enabling Debug Mode

**Option 1: Query String (temporary)**

```sh
http://localhost/viewer/?debug=true
```

**Option 2: LocalStorage (persistent)**

```javascript
// In browser console
Debug.enable()   // Enable debug mode
Debug.disable()  // Disable debug mode
Debug.toggle()   // Toggle debug mode
```

**Option 3: Direct localStorage**

```javascript
localStorage.setItem('debugMode', 'true')
```

### Debug Logger API

The `Debug` object is available globally:

```javascript
// Debug-level logs (only shown when debug mode is enabled)
window.Debug.log('Detailed diagnostic info', { someData });

// Important info (always shown, but not an error/warning)
window.Debug.info('✓ JPEG Lossless compression detected');

// Warnings (always shown)
window.Debug.warn('Missing DICOM tag, using fallback');

// Errors (always shown)
window.Debug.error('Critical error occurred', error);

// Check if debug mode is enabled
if (window.Debug.isEnabled()) {
  // Expensive debug operations
}
```

### What Gets Logged

**Production (debug OFF)**:

- ✅ Critical errors (file loading failures, parsing errors)
- ✅ Important warnings (unsupported compression, missing tags with fallback)
- ✅ Key status messages (JPEG Lossless detected, series loaded)
- ❌ Verbose diagnostic logs
- ❌ Pixel data extraction details
- ❌ JPEG fragment parsing
- ❌ Dimension calculations
- ❌ Window/level calculations

**Debug Mode (debug ON)**:

- ✅ All of the above, plus:
- ✅ Detailed DICOM tag inspection
- ✅ Pixel data extraction process
- ✅ JPEG decompression steps (fragment parsing, byte offsets)
- ✅ Dimension calculation logic
- ✅ Window/level setting decisions
- ✅ Transfer syntax and compression info
- ✅ ArrayBuffer and TypedArray operations

### Guidelines for Adding Logs

**Use `Debug.log()` for**:

- Verbose diagnostic information
- Step-by-step algorithm progress
- Data structure inspection
- Performance metrics
- Anything not needed by end users

**Use `Debug.info()` for**:

- Important status updates users might want to see
- Successful operations worth noting
- Compression format detection
- Series loading completion

**Use `Debug.warn()` (always shown) for**:

- Recoverable issues
- Fallback behavior
- Missing optional data with defaults
- Potential problems users should know about

**Use `Debug.error()` (always shown) for**:

- Critical failures
- Unhandled exceptions
- File loading errors
- Parsing failures

### Example Usage

```javascript
// Good: Debug logging for detailed diagnostics
window.Debug.log('Extracted dimensions from elements:', {
  rows, columns, bitsAllocated, samplesPerPixel
});

// Good: Info for important status
window.Debug.info('Successfully loaded 25 images');

// Good: Warning for user-facing issues
window.Debug.warn('Missing Window Width tag, using auto-windowing');

// Good: Error for critical failures
window.Debug.error('Failed to parse DICOM file:', error);
```

## Code Philosophy

### Lightweight and Maintainable

**Principle**: Keep the codebase lightweight, dependency-free (except essential libraries), and easy to understand.

- ✅ Use vanilla JavaScript ES6+ features
- ✅ Avoid unnecessary frameworks or build tools
- ✅ Comment complex logic, especially DICOM-specific operations
- ✅ Keep functions focused and single-purpose
- ❌ Don't add dependencies unless absolutely necessary
- ❌ Avoid over-engineering simple problems

**Example**:

```javascript
// Good: Simple, clear, lightweight
function formatDate(dicomDate) {
  if (!dicomDate || dicomDate.length !== 8) return '';
  return `${dicomDate.slice(0, 4)}-${dicomDate.slice(4, 6)}-${dicomDate.slice(6, 8)}`;
}

// Avoid: Adding moment.js just for date formatting
```

### Proper Reasoning and Documentation

**Principle**: Code should be self-documenting, but critical decisions need explanation.

- ✅ Document WHY, not just WHAT
- ✅ Explain DICOM-specific quirks and workarounds
- ✅ Add comments for non-obvious calculations
- ✅ Reference DICOM standards or source materials when relevant

**Example**:

```javascript
// Good: Explains the reasoning
// DICOM encapsulated pixel data uses little-endian byte order
// First item is offset table (length 0), skip it
const tag = view.getUint16(offset, true); // true = little-endian

// Poor: Just states the obvious
// Get the tag
const tag = view.getUint16(offset, true);
```

### Ask When Unclear

**Principle**: When requirements are ambiguous, ask for clarification before implementing.

- ✅ Clarify expected behavior before coding
- ✅ Ask about edge cases and error handling
- ✅ Verify DICOM tag interpretations with medical imaging standards
- ✅ Confirm UI/UX decisions with stakeholders
- ❌ Don't make assumptions about medical data interpretation
- ❌ Don't guess at DICOM tag meanings

## DICOM Tag Handling

### Critical: Use `x` Prefix Format

**The most important rule**: dicom-parser requires the `x` prefix format for DICOM element keys.

```javascript
// ✅ CORRECT - Use 'x' prefix
const patientName = DicomUtils.getStringValue(dataSet, 'x00100010');
const windowCenter = DicomUtils.getUint16(dataSet, 'x00281050');

// ❌ WRONG - Do NOT use '0x' prefix
const patientName = DicomUtils.getStringValue(dataSet, '0x00100010'); // Will fail!
```

**Why?** The dicom-parser library uses JavaScript object keys internally, and `0x` is interpreted as a numeric literal prefix, breaking the string key lookup.

### Common DICOM Tags Reference

Keep this reference handy when working with DICOM data:

| Tag | Format | Description | Type |
|-----|---------|-------------|------|
| `x00100010` | String | Patient Name | `getStringValue` |
| `x00100020` | String | Patient ID | `getStringValue` |
| `x00280010` | Number | Rows | `getUint16` |
| `x00280011` | Number | Columns | `getUint16` |
| `x00280100` | Number | Bits Allocated | `getUint16` |
| `x00281050` | Number | Window Center | `getUint16` or `getStringValue` |
| `x00281051` | Number | Window Width | `getUint16` or `getStringValue` |
| `x00080060` | String | Modality | `getStringValue` |
| `x00080008` | String | Image Type | `getStringValue` |

### Getting Numeric vs String Values

Some DICOM tags can be either numeric or string format:

```javascript
// Numeric fields: Use getUint16 for reliable numbers
const bits = DicomUtils.getUint16(dataSet, 'x00280100');
console.log(typeof bits); // "number"

// String fields that might contain control characters
const bitsString = DicomUtils.getStringValue(dataSet, 'x00280100');
console.log(bitsString); // Might contain non-printable characters!

// Best practice: Always use the appropriate type getter
```

### Handling Missing or Invalid Tags

Always check for null/undefined and validate:

```javascript
const sliceLocation = DicomUtils.getStringValue(dataSet, 'x00201041');
if (sliceLocation !== null && sliceLocation !== undefined) {
  const sliceLoc = parseFloat(sliceLocation);
  if (!isNaN(sliceLoc)) {
    // Safe to use sliceLoc
  }
}
```

## Documentation Updates

### When to Update README.md

Update `README.md` whenever:

1. **New features are added**
   - Add to Features section
   - Document usage in Usage section
   - Add to Changelog

2. **Configuration changes**
   - Update Configuration section
   - Add code examples

3. **New dependencies**
   - Update Libraries Used section
   - Include version numbers and licenses

4. **Breaking changes**
   - Document in Changelog
   - Update relevant sections
   - Add migration notes if needed

### README Update Checklist

When adding a new feature:

- [ ] Add to Features list (with brief description)
- [ ] Add usage instructions (Desktop/Mobile sections)
- [ ] Update keyboard shortcuts table if applicable
- [ ] Document any new configuration options
- [ ] Add to Technical Details if relevant
- [ ] Update Changelog with version bump
- [ ] Add any new DICOM tags to reference tables

### About & Licenses Modal Updates

Located in `index.html` within the `#infoModal` div:

```html
<div class="library-info">
  <h4>Library Name vX.X.X</h4>
  <p><strong>License:</strong> MIT License</p>
  <p><strong>Purpose:</strong> Brief description</p>
  <p><a href="https://github.com/..." target="_blank" rel="noopener">GitHub URL</a></p>
</div>
```

**Update when**:

- Adding new third-party library
- Updating library version
- Changing library licenses
- Adding usage instructions

**Keep it**:

- Concise (1-2 sentences per library)
- Up-to-date with actual versions in `lib/` folder
- Legally accurate (verify licenses)

## Development Best Practices

### File Organization

```
js/
├── app.js              # Bootstrap and initialization
├── dicom-loader.js     # DICOM file loading and series management
├── dicom-utils.js      # DICOM parsing utilities and helpers
└── ui-manager.js       # UI rendering, events, and display logic
```

**Keep separation of concerns**:

- DICOM parsing → `dicom-utils.js`
- File management → `dicom-loader.js`
- User interface → `ui-manager.js`
- Initialization → `app.js`

### Error Handling

Always provide meaningful error messages:

```javascript
// Good: Specific error with context
if (dims.rows < 64 || dims.columns < 64) {
  throw new Error(`Invalid dimensions: ${dims.rows} x ${dims.columns}`);
}

// Poor: Vague error
if (dims.rows < 64 || dims.columns < 64) {
  throw new Error('Bad dimensions');
}
```

### Console Logging Strategy

Use structured logging for debugging:

```javascript
// Good: Structured, informative
console.log('DICOM metadata:', {
  patientName,
  dimensions: { rows, columns },
  windowSettings: { center, width }
});

// Poor: Unstructured
console.log(patientName, rows, columns, center, width);
```

**When to use**:

- Development debugging: `console.log()`
- Warnings (non-fatal): `console.warn()`
- Errors (fatal): `console.error()`

**Remove before production**:

- Debug-only logs (or use a debug flag)
- Performance timing logs
- Verbose data dumps

### CSS and Styling

Use CSS variables for maintainability:

```css
:root {
  --accent-color: #58a6ff;
  --bg-primary: #0d1117;
  --text-primary: #c9d1d9;
  /* ... */
}

.button {
  background-color: var(--accent-color); /* Good */
  /* background-color: #58a6ff; */ /* Poor */
}
```

### Mobile-First Considerations

Always test on:

- Desktop (Chrome, Firefox, Safari)
- Tablet (iPad, Android tablet)
- Mobile (iPhone, Android phone)

**Mobile-specific issues to watch**:

- Touch event handling
- Viewport height (use `vh` carefully)
- Pinch zoom interactions
- Swipe gesture conflicts
- Small screen text readability

## Version Management

### Semantic Versioning

This project follows [Semantic Versioning](https://semver.org/):

- **Major version (X.0.0)**: Breaking changes, major architectural changes, removed features
- **Minor version (0.X.0)**: New features, significant enhancements, non-breaking additions
- **Patch version (0.0.X)**: Bug fixes, minor improvements, documentation updates

### Before Creating a Git Commit

Follow this workflow:

1. **Reflect on all changes** made in the current development session
2. **Assess version impact**:
   - List new features added
   - List bugs fixed
   - Note any breaking changes
   - Identify documentation updates
3. **Recommend version increase** based on the highest-impact change
4. **Get user approval** for the version bump
5. **Update version numbers** in all relevant files
6. **Create commit with proper message** (see below)

### Files to Update When Versioning

When bumping version, update:

```html
<!-- index.html (footer) -->
<footer class="footer">
  <p>MRT DICOM Viewer v2.0 | Navigate images: ...</p>
</footer>
```

```markdown
<!-- README.md (changelog section) -->
### Version 2.0.1 (Current Release)

- **New**: Debug logging system with enable/disable/toggle
- **Fixed**: Variable shadowing bug blocking global window access
- **Improved**: Clean production console with controlled debug output
```

### Git Commit Message Format

Use descriptive, conventional commit messages:

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

**Types**:

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation only
- `style`: Code style (formatting, no logic change)
- `refactor`: Code restructuring
- `perf`: Performance improvement
- `test`: Adding tests
- `chore`: Maintenance tasks

**Examples**:

```
feat(overlay): add DICOM metadata overlay with toggle control

- Implements 4-corner text display based on Siemens MagicView
- Overlay text stays readable when zoomed (separate HTML layer)
- Toggle available in both normal and fullscreen modes
- Fixes bits display using direct dataSet access

Version: 2.0.0
```

```
fix(debug): fix variable shadowing and debug API access

- Rename const window to windowSettings in ui-manager.js
- Update all Debug calls to use window.Debug.* prefix
- Add localStorage persistence for debug mode
- Update documentation with correct API usage

Version: 2.0.1
```

```
docs: add development guidelines and Copilot instructions

- Create DEVELOPMENT.md with best practices
- Create .github/copilot-instructions.md
- Update README.md with new features
```

## Debugging Strategies

### DICOM Data Issues

1. **Check the raw dataSet**:

```javascript
console.log('DataSet elements:', Object.keys(currentImage.dataSet.elements));
```

1. **Verify tag format**:

```javascript
// If failing, check the exact format
console.log('Tag exists?', 'x00100010' in dataSet.elements);
console.log('Wrong format?', '0x00100010' in dataSet.elements);
```

1. **Inspect actual values**:

```javascript
const value = DicomUtils.getStringValue(dataSet, 'x00100010');
console.log('Value:', value, 'Type:', typeof value);
// Check for control characters
console.log('Char codes:', Array.from(value).map(c => c.charCodeAt(0)));
```

### Rendering Issues

1. **Verify canvas dimensions**:

```javascript
console.log('Canvas size:', canvas.width, 'x', canvas.height);
console.log('Expected:', dims.rows, 'x', dims.columns);
```

1. **Check pixel data**:

```javascript
console.log('Pixel data length:', pixelData.length);
console.log('Expected length:', dims.rows * dims.columns * samplesPerPixel);
console.log('Value range:', { min: Math.min(...pixelData), max: Math.max(...pixelData) });
```

1. **Inspect window settings**:

```javascript
console.log('Window:', { center, width, min: center - width/2, max: center + width/2 });
```

### Browser Developer Tools

Essential tools for debugging:

- **Console**: Error messages, logs
- **Network**: DICOM file loading, CORS issues
- **Elements**: CSS styling, DOM structure
- **Sources**: Breakpoints, step-through debugging
- **Performance**: Canvas rendering performance
- **Application**: localStorage, cache inspection

## Common Pitfalls

### 1. DICOM Tag Prefix Confusion

❌ **Wrong**:

```javascript
const name = DicomUtils.getStringValue(dataSet, '0x00100010');
```

✅ **Correct**:

```javascript
const name = DicomUtils.getStringValue(dataSet, 'x00100010');
```

### 2. String vs Number Type Confusion

❌ **Wrong**: Assuming all values are strings

```javascript
const bits = currentImage.metadata.bitsAllocated; // Might be control char!
display(`${bits} bit`); // Shows weird symbol
```

✅ **Correct**: Use proper type getter

```javascript
const bits = DicomUtils.getUint16(currentImage.dataSet, 'x00280100');
if (bits && bits > 0) {
  display(`${bits} bit`);
}
```

### 3. Missing Null Checks

❌ **Wrong**:

```javascript
const sliceLoc = parseFloat(patientInfo.sliceLocation);
display(sliceLoc.toFixed(1)); // Crashes if undefined
```

✅ **Correct**:

```javascript
if (patientInfo.sliceLocation !== null && patientInfo.sliceLocation !== undefined) {
  const sliceLoc = parseFloat(patientInfo.sliceLocation);
  if (!isNaN(sliceLoc)) {
    display(sliceLoc.toFixed(1));
  }
}
```

### 4. CSS Transform Scaling Issues

❌ **Wrong**: Drawing overlay on canvas (scales with zoom)

```javascript
ctx.fillText('Patient Name', 10, 10); // Scales with canvas transform
```

✅ **Correct**: Use separate HTML layer

```html
<div class="overlay-layer" style="position: absolute; pointer-events: none;">
  Patient Name
</div>
```

### 5. Array/String Encoding Issues

❌ **Wrong**: Direct string concatenation with DICOM values

```javascript
const imageType = metadata.imageType; // Might have backslashes
display(imageType); // Shows: ORIGINAL\PRIMARY\M\NORM...
```

✅ **Correct**: Parse and simplify

```javascript
const imageTypeParts = metadata.imageType.split('\\');
display(imageTypeParts[0]); // Shows: ORIGINAL
```

## Reference Materials

### Essential Documentation

- **DICOM Standard**: [https://www.dicomstandard.org/](https://www.dicomstandard.org/)
- **dicom-parser**: [https://github.com/cornerstonejs/dicomParser](https://github.com/cornerstonejs/dicomParser)
- **Cornerstone.js**: [https://github.com/cornerstonejs/cornerstone](https://github.com/cornerstonejs/cornerstone)

### Inspiration Sources

- **Siemens MagicView**: pcmv.ini configuration file (overlay field mappings)
- Original CD-ROM viewer interface design

### Development Tools

- **DICOM Viewers**: Use RadiAnt or Horos to verify DICOM file validity
- **Hex Editors**: HxD or 010 Editor for inspecting raw DICOM binary
- **Online Validators**: [https://www.dicomlibrary.com/](https://www.dicomlibrary.com/)

---

## Contributing

When contributing code:

1. Follow the code philosophy outlined above
2. Update README.md for user-facing changes
3. Update this DEVELOPMENT.md for technical insights
4. **Update `.github/copilot-instructions.md` if adding critical patterns or common pitfalls**
5. **Keep DEVELOPMENT.md and copilot-instructions.md in sync** - significant guideline changes should be reflected in both
6. Test on multiple browsers and devices
7. Verify DICOM tag handling with real medical images
8. Document any lessons learned or gotchas

## Questions?

If something is unclear:

- Check DICOM standard documentation
- Inspect actual DICOM files with hex editor
- Test with reference DICOM viewers
- Ask for clarification rather than guessing

**Remember**: Medical imaging software requires precision and attention to detail. When in doubt, ask!

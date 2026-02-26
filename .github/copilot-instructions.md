# GitHub Copilot Instructions - MRT DICOM Viewer

This document provides essential guidelines for GitHub Copilot when assisting with the MRT DICOM Viewer project.

> **Note**: Keep this file in sync with `DEVELOPMENT.md`. When making significant changes to project guidelines, update both files.

## Documentation Rules

- **Do NOT create non-essential markdown files** (no summary files, change logs, etc.)
- **Follow markdown linting rules** (proper heading hierarchy, no trailing spaces, fenced code blocks)
- Only create/update documentation files when explicitly requested or when updating existing docs
- Keep documentation concise and focused

## Critical Rules

### 1. DICOM Tag Format (MOST IMPORTANT!)

**Always use `x` prefix, NEVER `0x` prefix:**

```javascript
// ✅ CORRECT
const patientName = DicomUtils.getStringValue(dataSet, "x00100010");
const windowCenter = DicomUtils.getUint16(dataSet, "x00281050");

// ❌ WRONG - Will break!
const patientName = DicomUtils.getStringValue(dataSet, "0x00100010");
```

**Why**: dicom-parser library requires `x` prefix format for element keys.

### 2. Use Proper Type Getters

```javascript
// Numeric values: Use getUint16
const bits = DicomUtils.getUint16(dataSet, "x00280100"); // Returns number

// String values: Use getStringValue
const patientName = DicomUtils.getStringValue(dataSet, "x00100010"); // Returns string
```

**Never assume metadata strings are clean** - they may contain control characters. Always prefer dataSet access for numeric values.

### 3. Debug Logging

**Use the Debug logger for all console output:**

```javascript
// ✅ Debug-only diagnostics (hidden in production)
window.Debug.log("Detailed diagnostic info", { data });
window.Debug.log("Parsing JPEG fragment", offset, length);

// ✅ Important status (always shown)
window.Debug.info("✓ Successfully loaded 25 images");

// ✅ Warnings (always shown)
window.Debug.warn("Missing tag, using fallback");

// ✅ Errors (always shown)
window.Debug.error("Critical failure:", error);
```

**Guidelines**:

- Use `Debug.log()` for verbose diagnostics (shown only when debug mode enabled)
- Use `Debug.info()` for important status messages (always shown)
- Use `Debug.warn()` for recoverable issues (always shown)
- Use `Debug.error()` for critical failures (always shown)
- Never use raw `console.log()` - always use Debug API

**Enable debug mode**:

- URL: `?debug=true`
- Console: `Debug.enable()`
- localStorage: `localStorage.setItem('debugMode', 'true')`

### 4. Code Philosophy

- **Lightweight**: Use vanilla JavaScript, avoid unnecessary dependencies
- **Clear reasoning**: Comment WHY, not just WHAT
- **Ask when unclear**: Don't guess DICOM interpretations or medical data handling
- **Null safety**: Always validate before using values

```javascript
// Always check for null/undefined
if (value !== null && value !== undefined) {
  const parsed = parseFloat(value);
  if (!isNaN(parsed)) {
    // Safe to use
  }
}
```

### 4. Documentation Updates

**When adding features, update:**

- [ ] `README.md` - Features section, Usage section, Changelog
- [ ] `index.html` - About & Licenses modal if new library added
- [ ] `DEVELOPMENT.md` - Technical insights, common pitfalls
- [ ] `.github/copilot-instructions.md` - Critical new patterns or rules

**Keep both `.github/copilot-instructions.md` and `DEVELOPMENT.md` in sync** - when updating one, check if the other needs updates too.

### 5. Common DICOM Tags Reference

| Tag         | Description    | Getter           |
| ----------- | -------------- | ---------------- |
| `x00100010` | Patient Name   | `getStringValue` |
| `x00100020` | Patient ID     | `getStringValue` |
| `x00280010` | Rows           | `getUint16`      |
| `x00280011` | Columns        | `getUint16`      |
| `x00280100` | Bits Allocated | `getUint16`      |
| `x00281050` | Window Center  | `getUint16`      |
| `x00281051` | Window Width   | `getUint16`      |
| `x00080060` | Modality       | `getStringValue` |
| `x00080008` | Image Type     | `getStringValue` |

### 6. File Organization

```
js/
├── app.js              # Initialization only
├── dicom-loader.js     # File loading, series management
├── dicom-utils.js      # DICOM parsing utilities
└── ui-manager.js       # UI, rendering, events
```

**Keep separation of concerns** - DICOM parsing in utils, UI in ui-manager, loading in loader.

### 7. Common Pitfalls to Avoid

#### ❌ Wrong: `0x` prefix

```javascript
const name = DicomUtils.getStringValue(dataSet, "0x00100010");
```

#### ❌ Wrong: Using metadata strings for numeric values

```javascript
const bits = currentImage.metadata.bitsAllocated; // Might be control char!
```

#### ❌ Wrong: No null checks

```javascript
const sliceLoc = parseFloat(patientInfo.sliceLocation);
display(sliceLoc.toFixed(1)); // Crashes if undefined
```

#### ❌ Wrong: Canvas overlay scales with zoom

```javascript
ctx.fillText("Patient Name", 10, 10); // Scales with transform
```

#### ✅ Correct: Separate HTML overlay layer

```html
<div class="overlay-layer" style="position: absolute; pointer-events: none;">
  Patient Name
</div>
```

### 8. Error Handling

Always provide specific, actionable error messages:

```javascript
// Good
throw new Error(`Invalid dimensions: ${dims.rows} x ${dims.columns}`);

// Poor
throw new Error("Bad dimensions");
```

### 9. Mobile Considerations

- Test touch events (swipe, pinch)
- Use `vh` carefully (header/footer overlap)
- Ensure text is readable on small screens
- Prevent zoom conflicts with pinch gestures

### 10. CSS Best Practices

```css
/* Use CSS variables */
.button {
  background-color: var(--accent-color); /* Good */
  /* background-color: #58a6ff; */ /* Avoid hardcoding */
}
```

## Version Management

### Before Creating a Git Commit

1. **Reflect on changes made** in the current session
2. **Assess version impact** using semantic versioning:
   - **Major (X.0.0)**: Breaking changes, architectural changes
   - **Minor (0.X.0)**: New features, significant enhancements
   - **Patch (0.0.X)**: Bug fixes, minor improvements
3. **Recommend version increase** to the user
4. **Wait for approval** before updating version numbers
5. **Update version in these files**:
   - `README.md` (title or changelog)
   - `index.html` (footer)
   - Any version constants in code
6. **Create commit message** following project conventions

### Version Update Locations

```html
<!-- index.html footer -->
<p>
  MRT DICOM Viewer v2.0 | Navigate images: Arrow keys, scroll wheel, or swipe
</p>
```

```markdown
<!-- README.md changelog -->

### Version 2.0 (Current Release)

- New features...
```

## Quick Reference

### When to Update Documentation

| Change               | Update                                     |
| -------------------- | ------------------------------------------ |
| New feature          | README.md (Features, Usage, Changelog)     |
| New DICOM tag        | DEVELOPMENT.md (tag reference table)       |
| New library          | README.md + index.html (About modal)       |
| New pitfall          | DEVELOPMENT.md + copilot-instructions.md   |
| Configuration change | README.md (Configuration section)          |
| Breaking change      | README.md (Changelog with migration notes) |

### Debugging DICOM Issues

1. Check tag format: `console.log('x00100010' in dataSet.elements);`
2. Inspect value type: `console.log(value, typeof value);`
3. Check for control chars: `Array.from(value).map(c => c.charCodeAt(0))`
4. Verify with proper getter: `DicomUtils.getUint16(dataSet, 'x00280100')`

## Resources

- Full guidelines: See `DEVELOPMENT.md` in project root
- DICOM Standard: https://www.dicomstandard.org/
- dicom-parser docs: https://github.com/cornerstonejs/dicomParser

---

**Remember**: Always ask for clarification rather than guessing about DICOM data interpretation or medical imaging requirements. Precision is critical in medical software.

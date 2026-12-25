# Libraries

Unmodified files from npm, committed because they are part of the deployed site. Copyright and licenses, including those
of the packages contained in dicom-parser, are in [LICENSES.md](LICENSES.md).

| File | Source | Purpose |
| ---- | ------ | ------- |
| `dicom-parser.min.js` | [dicom-parser 1.8.3](https://unpkg.com/dicom-parser@1.8.3/dist/dicomParser.min.js) | Reads DICOM files |
| `jpeg-lossless-decoder.min.js` | [jpeg-lossless-decoder-js 2.1.2](https://unpkg.com/jpeg-lossless-decoder-js@2.1.2/release/lossless-min.js) | Unpacks JPEG Lossless images |
| `decoder-init.js` | Own code | Makes the decoder, an ES module, available to the other scripts |

The first line of `dicom-parser.min.js` says 1.8.2; that is how version 1.8.3 was published.

To download the files again, run `download-libraries.ps1` and `download-decoder.ps1` (Windows), or
`bash download-libraries.sh lib` for dicom-parser only.

When adding or updating a library, also update `LICENSES.md`, the download scripts, the About dialog in `index.html` and
the README. Check whether the file contains other packages, e.g. in its source map.

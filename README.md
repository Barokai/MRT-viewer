# MRT DICOM Viewer

View MRI images from a CD or download directly in your browser: <https://barokai.github.io/MRT-viewer/>

**Your images stay on your device.** Files are read by your browser and kept in memory only. They are never
uploaded or stored, and closing or reloading the page discards them.

> Not a medical device. Not for diagnostic use.

## Usage

1. Click **Open folder** and choose the folder with your images (e.g. the whole CD), or drop it onto the page. Use
   **Open ZIP or files** for ZIP files, and on phones. The browser may call this an "upload"; the files are still only read locally.
2. Pick a series on the left and browse the images. Several examinations opened together are grouped, newest first.
   Opening something else replaces them.
3. Click **Close** to remove the images from memory.

| Action             | Desktop                    | Touch                  |
| ------------------ | -------------------------- | ---------------------- |
| Previous/next      | Arrow keys, mouse wheel    | Swipe                  |
| Brightness/contrast | Window level/width sliders | Same                   |
| Reset window       | `R`                        | Reset button           |
| Fullscreen         | `F`, `Esc` to exit         | Fullscreen button      |
| Zoom (fullscreen)  | Mouse wheel                | Pinch                  |
| Pan (zoomed)       | Drag                       | Drag                   |

The app explains this under "How to", and what happens to your data under "About".

"Show DICOM Overlay" displays patient, study, series and image details in the corners. Mind this and the header when
sharing screenshots.

The viewer can be installed as an app (“Install” in Chrome and Edge, “Add to Home Screen” on phones) and works offline
after the first visit.

## Supported files

- Uncompressed (Little Endian) and JPEG Lossless images, 8 and 16 bit
- Grayscale and RGB, single and multi-frame
- ZIP archives with such images, also several at once or nested. They are unpacked in memory only. Archives with a
  password must be unpacked first.

Reports, viewer software and other files in the folder are skipped. Other compressions (e.g. JPEG 2000, JPEG-LS, RLE)
show an error instead of a wrong image. Files must have the standard DICOM header (`DICM`).

## Privacy

- A Content-Security-Policy makes the browser block every request except loading the app's own files.
- Images, their details and settings are never stored. No cookies, analytics or third-party servers.
- Only the app's own files are saved in the browser, so that it starts offline. `sw.js` holds the fixed list and adds
  nothing while the app is used.
- GitHub hosts the page and, like any web host, sees the IP address of visitors, but never the images.

## Development

Plain HTML, CSS and JavaScript without a build step:

```sh
npm start   # then open http://localhost:8080
npm test
```

Opening `index.html` directly from disk does not work, because browsers block JavaScript modules there. Add
`?debug=true` to the address for detailed console logs.

Every push to `main` is tested and published to GitHub Pages by `.github/workflows/pages.yml`, which copies only
`index.html`, `manifest.webmanifest`, `sw.js`, `css`, `icons`, `js` and `lib`. The Pages source must be set to "GitHub Actions" in the repository settings.

Medical images must never be committed. `.gitignore` covers `SERIES/`, `Source/`, `local/`, `DICOMDIR`, `*.dcm` and
`*.ima`, but many DICOM files have no extension: keep test data outside of the repository.

See [AGENTS.md](AGENTS.md) for conventions and [DEVELOPMENT.md](DEVELOPMENT.md) for details.

## Libraries

- [dicom-parser](https://github.com/cornerstonejs/dicomParser) 1.8.3 by Chris Hafey: reads DICOM files
- [jpeg-lossless-decoder-js](https://github.com/rii-mango/JPEGLosslessDecoderJS) 2.1.2 by Helmut Dersch and
  Michael Martinez: unpacks compressed images

Both are MIT licensed. dicom-parser contains further packages under MIT, BSD, ISC and zlib licenses. All authors and
licenses are in [lib/LICENSES.md](lib/LICENSES.md).

## Versions

The version lives in `package.json`, and [CHANGELOG.md](CHANGELOG.md) is shown in the app under "What's new". To release a
change, add an entry for the new version at the top of `CHANGELOG.md`, then run one of:

```sh
npm run version:patch   # fixes
npm run version:minor   # new features
npm run version:major   # breaking changes
```

This also updates `js/release-info.js`, from which the app reads both. After editing only the changelog, run
`npm run release-info`. The tests fail if the three do not match. Once merged, the commit gets the tag
`v<version>`.

## License

[MIT](LICENSE). The bundled libraries have their own licenses, see [lib/LICENSES.md](lib/LICENSES.md).

The code was written with the help of AI assistants (GitHub Copilot and Claude).

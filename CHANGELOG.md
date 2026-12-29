# Changelog

<!--
Shown in the app under "What's new", hence written for the people using it.
Newest first. Headings: "## 1.2.3 – YYYY-MM-DD".
One bullet per change that users notice, on one line, optionally starting with "**Topic:**".
No internals (tooling, refactoring): those are in the git history. Parsed by scripts/release-info.js.
-->

## 3.2.1 – 2026-12-29

- **Clearer button:** “Open files” is now called “Open ZIP or files”.
- **Help:** “How to” explains how to switch to other images and how to open several examinations together.

## 3.2.0 – 2026-12-29

- **ZIP files:** Open or drop them directly, also several at once. No need to unpack them first, unless they have a password.
- **Privacy:** ZIP files are unpacked in memory only. Nothing is stored or uploaded.
- **Several examinations:** If you open more than one, the series list groups them, newest first.
- **No duplicates:** Images that are in your selection twice are shown once.

## 3.1.0 – 2026-12-27

- **Install as an app:** On your computer or phone, now with its own icon.
- **Works offline:** After the first visit, the viewer also starts without internet.
- **Privacy:** Only the viewer itself is saved for this. Your images are still never stored.

## 3.0.2 – 2026-12-25

- **Credits:** "About" now names the authors of the libraries and links to all licenses.
- **Faster:** A large library that was not needed is gone, so the page loads less than half as much.

## 3.0.1 – 2026-12-24

- **Fixed:** The brightness and contrast sliders start at the values of the image, so it no longer jumps when you move them.
- **Sliders:** Their range now fits the image.

## 3.0.0 – 2026-12-24

- **Your own images:** Open or drop a folder from your CD or download. Images are read on your device and no longer have to be on the server.
- **Privacy:** The page blocks every connection except loading its own files, and saves nothing in your browser.
- **Series:** Images are grouped by series, with their description, and sorted by image number.
- **More images:** Signed, rescaled, inverted and multi-frame images are displayed correctly.
- **Unsupported formats:** They show an error instead of a wrong image.
- **Overlay:** The slice details now belong to the image on screen, not to the first one of the series.
- **Help:** New "How to" and "What's new" windows, and more about your data under "About".

## 2.0.1 – 2026-02-27

- **Fixed:** An error that could keep images from being displayed.

## 2.0.0 – 2026-02-26

- **Fullscreen:** With zoom and pan, by mouse or touch.
- **Overlay:** Patient, study, series and image details in the corners of the image.
- **Brightness:** Images start with the brightness and contrast stored in them.

## 1.0.0 – 2026-02-24

- **First version:** Browse MRI series, adjust brightness and contrast, on desktop and mobile.

/**
 * Service worker: lets the app start without internet.
 *
 * Privacy: only the files listed here are ever saved, once per version, straight from the server.
 * Nothing is added to the cache while the app is used, so opened images cannot get into it.
 */

// release-info.js expects a window. Importing it also makes browsers notice new versions.
self.window = self;
importScripts('js/release-info.js');

const FILES = [
  './',
  'manifest.webmanifest',
  'icons/favicon.svg',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'css/style.css',
  'lib/dicom-parser.min.js',
  'lib/decoder-init.js',
  'lib/jpeg-lossless-decoder.min.js',
  'js/debug.js',
  'js/dicom-utils.js',
  'js/pixel-data.js',
  'js/zip-reader.js',
  'js/dicom-loader.js',
  'js/ui-manager.js',
  'js/release-info.js',
  'js/dialogs.js',
  'js/app.js'
];

// Other apps on the same domain share the cache storage, so the prefix marks what is ours
const PREFIX = 'mrt-viewer-';
const CACHE = PREFIX + self.RELEASE_INFO.version;
const URLS = new Set(FILES.map(file => new URL(file, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([...URLS].map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const outdated = (await caches.keys()).filter(name => name.startsWith(PREFIX) && name !== CACHE);
    await Promise.all(outdated.map(name => caches.delete(name)));
  })());
});

// The network comes first, so the app is always current; the saved copy is only for being offline
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  url.search = '';
  if (event.request.method !== 'GET' || !URLS.has(url.href)) return;

  event.respondWith(fetch(event.request).catch(async () =>
    // Unlike caches.open, this does not create the cache if a newer version has removed it
    await caches.match(url.href, { cacheName: CACHE }) || Response.error()));
});

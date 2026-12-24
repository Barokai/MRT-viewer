// Run with: node --test tests/*.test.js
// Uses generated DICOM data only, never real patient images.
const test = require('node:test');
const assert = require('node:assert');

globalThis.window = { Debug: { log() { }, warn() { }, error() { } } };
globalThis.dicomParser = require('../lib/dicom-parser.min.js');
globalThis.DicomUtils = require('../js/dicom-utils.js');
const PixelData = require('../js/pixel-data.js');

function element(group, number, vr, value) {
  let data = value;
  if (vr === 'US') {
    data = Buffer.alloc(2);
    data.writeUInt16LE(value);
  } else if (!Buffer.isBuffer(value)) {
    data = Buffer.from(String(value));
    if (data.length % 2) data = Buffer.concat([data, Buffer.from(vr === 'UI' ? '\0' : ' ')]);
  }
  const long = vr === 'OW';
  const header = Buffer.alloc(long ? 12 : 8);
  header.writeUInt16LE(group, 0);
  header.writeUInt16LE(number, 2);
  header.write(vr, 4);
  if (long) header.writeUInt32LE(data.length, 8);
  else header.writeUInt16LE(data.length, 6);
  return Buffer.concat([header, data]);
}

test('default window: stored in the image, else from its values', () => {
  const none = { windowCenter: null, windowWidth: null };
  assert.deepEqual(PixelData.getDefaultWindow({ windowCenter: 0, windowWidth: 400 }, 0, 9), { center: 0, width: 400 });
  assert.deepEqual(PixelData.getDefaultWindow(none, 0, 1000), { center: 500, width: 1200 });
  assert.deepEqual(PixelData.getDefaultWindow({ windowCenter: 5, windowWidth: 0 }, 0, 10), { center: 5, width: 12 });
});

test('slider limits include the window and the values', () => {
  const check = (center, width, min, max) => {
    const limits = PixelData.getWindowLimits({ center, width }, min, max);
    assert.ok(limits.center.min <= Math.min(center, min) && limits.center.max >= Math.max(center, max));
    assert.ok(limits.width.min > 0 && limits.width.max >= width && limits.width.max >= max - min);
    return limits;
  };
  assert.equal(check(1200, 2600, 0, 4095).step, 1);
  assert.equal(check(-600, 1500, -1024, 3071).decimals, 0);
  assert.equal(check(5000, 100, 0, 200).step, 1);
  assert.equal(check(0.25, 0.6, 0, 0.5).step, 0.001);
  check(7, 0, 7, 7);
});

// 2 columns x 1 row
function dataSet(pixels, options = {}) {
  const o = { syntax: '1.2.840.10008.1.2.1', samples: 1, color: 'MONOCHROME2', bits: 16, stored: 16, signed: 0, ...options };
  const parts = [Buffer.alloc(128), Buffer.from('DICM'), element(0x02, 0x10, 'UI', o.syntax),
    element(0x28, 0x02, 'US', o.samples), element(0x28, 0x04, 'CS', o.color)];
  if (o.planar) parts.push(element(0x28, 0x06, 'US', o.planar));
  if (o.frames) parts.push(element(0x28, 0x08, 'IS', o.frames));
  parts.push(element(0x28, 0x10, 'US', 1), element(0x28, 0x11, 'US', 2), element(0x28, 0x100, 'US', o.bits),
    element(0x28, 0x101, 'US', o.stored), element(0x28, 0x102, 'US', o.stored - 1), element(0x28, 0x103, 'US', o.signed));
  if (o.slope) parts.push(element(0x28, 0x1052, 'DS', o.intercept), element(0x28, 0x1053, 'DS', o.slope));
  parts.push(element(0x7fe0, 0x10, 'OW', pixels));
  return dicomParser.parseDicom(new Uint8Array(Buffer.concat(parts)));
}

const words = (...values) => Buffer.from(new Uint16Array(values).buffer);
const values = (...args) => Array.from(PixelData.decode(...args).values);

test('unsigned and signed values', () => {
  assert.deepStrictEqual(values(dataSet(words(1, 0xffff))), [1, 65535]);
  assert.deepStrictEqual(values(dataSet(words(1, 0xffff), { signed: 1 })), [1, -1]);
});

test('ignores bits outside of bits stored', () => {
  assert.deepStrictEqual(values(dataSet(words(0xf001, 0x0fff), { stored: 12 })), [1, 4095]);
  assert.deepStrictEqual(values(dataSet(words(0x0fff, 0x07ff), { stored: 12, signed: 1 })), [-1, 2047]);
});

test('applies rescale slope and intercept', () => {
  assert.deepStrictEqual(values(dataSet(words(1, 2), { slope: '2', intercept: '-10' })), [-8, -6]);
});

test('reads the requested frame', () => {
  assert.deepStrictEqual(values(dataSet(words(1, 2, 3, 4), { frames: 2 }), 1), [3, 4]);
});

test('interleaves planar RGB', () => {
  const pixels = Buffer.from([1, 2, 3, 4, 5, 6]);
  const options = { samples: 3, color: 'RGB', bits: 8, stored: 8, planar: 1 };
  assert.deepStrictEqual(values(dataSet(pixels, options)), [1, 3, 5, 2, 4, 6]);
});

test('refuses what it cannot display correctly', () => {
  assert.throws(() => values(dataSet(words(1, 2), { syntax: '1.2.840.10008.1.2.4.90' })), /JPEG 2000/);
  assert.throws(() => values(dataSet(words(1, 2), { color: 'PALETTE COLOR' })), /color format/);
  assert.throws(() => values(dataSet(words(1))), /incomplete/);
});

test('escapes header text for HTML', () => {
  assert.strictEqual(DicomUtils.escapeHtml('<b>"&\''), '&#60;b&#62;&#34;&#38;&#39;');
});

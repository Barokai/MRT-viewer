// Uses generated DICOM data only, never real patient images.
const test = require('node:test');
const assert = require('node:assert');
const zlib = require('node:zlib');

globalThis.window = { Debug: { log() { }, warn() { }, error() { } } };
globalThis.dicomParser = require('../lib/dicom-parser.min.js');
globalThis.DicomUtils = require('../js/dicom-utils.js');
globalThis.PixelData = require('../js/pixel-data.js');
globalThis.ZipReader = require('../js/zip-reader.js');
const DicomLoader = require('../js/dicom-loader.js');

const u16 = value => { const b = Buffer.alloc(2); b.writeUInt16LE(value); return b; };
const u32 = value => { const b = Buffer.alloc(4); b.writeUInt32LE(value); return b; };
const u64 = value => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(value)); return b; };

function zip(files, { method = 8, zip64 = false, encrypted = false, comment = '', wrongCrc = false } = {}) {
  const locals = [];
  const directory = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const packed = method === 8 ? zlib.deflateRawSync(content) : content;
    const flags = encrypted ? 1 : 8;
    const crc = u32((zlib.crc32(content) ^ (wrongCrc ? 1 : 0)) >>> 0);
    // Sizes are only in the directory, like in archives that a server creates while sending
    const local = Buffer.concat([u32(0x04034b50), u16(20), u16(flags), u16(method), Buffer.alloc(16),
      u16(name.length), u16(3), Buffer.from(name), Buffer.from('abc'), packed]);
    const extra = zip64
      ? Buffer.concat([u16(9), u16(1), Buffer.from('x'), u16(1), u16(24), u64(content.length), u64(packed.length), u64(offset)])
      : Buffer.alloc(0);
    const value = number => u32(zip64 ? 0xffffffff : number);
    directory.push(Buffer.concat([u32(0x02014b50), u16(20), u16(20), u16(flags), u16(method), u32(0), crc,
      value(packed.length), value(content.length), u16(name.length), u16(extra.length), u16(0), u16(0), u16(0), u32(0),
      value(offset), Buffer.from(name), extra]));
    locals.push(local);
    offset += local.length;
  }
  const list = Buffer.concat(directory);
  const count = directory.length;
  const end64 = zip64
    ? [u32(0x06064b50), u64(44), u16(45), u16(45), u32(0), u32(0), u64(count), u64(count), u64(list.length), u64(offset),
      u32(0x07064b50), u32(0), u64(offset + list.length), u32(1)]
    : [];
  return Buffer.concat([...locals, list, ...end64, u32(0x06054b50), u16(0), u16(0),
    u16(zip64 ? 0xffff : count), u16(zip64 ? 0xffff : count), u32(zip64 ? 0xffffffff : list.length),
    u32(zip64 ? 0xffffffff : offset), u16(comment.length), Buffer.from(comment)]);
}

function dicom(uid, pixel = 1, { study = '1.8', date = '20260101', series = '1.9', number = '1' } = {}) {
  const element = (group, number, vr, data) => {
    if (data.length % 2) data = Buffer.concat([data, Buffer.from('\0')]);
    const length = vr === 'OW' ? Buffer.concat([u16(0), u32(data.length)]) : u16(data.length);
    return Buffer.concat([u16(group), u16(number), Buffer.from(vr), length, data]);
  };
  return Buffer.concat([Buffer.alloc(128), Buffer.from('DICM'),
    element(0x02, 0x10, 'UI', Buffer.from('1.2.840.10008.1.2.1')), element(0x08, 0x18, 'UI', Buffer.from(uid)),
    element(0x08, 0x20, 'DA', Buffer.from(date)), element(0x20, 0x0d, 'UI', Buffer.from(study)),
    element(0x20, 0x0e, 'UI', Buffer.from(series)), element(0x20, 0x11, 'IS', Buffer.from(number)), element(0x7fe0, 0x10, 'OW', Buffer.alloc(20000, pixel))]);
}

const load = async (...contents) => {
  const progress = [];
  const result = await new DicomLoader().loadFiles(contents.map(c => new File([c], 'x')), (...p) => progress.push(p));
  return { ...result, progress, images: result.series.flatMap(s => s.images).length };
};
const summary = ({ images, failed, encrypted }) => ({ images, failed, encrypted });
const fine = images => ({ images, failed: 0, encrypted: false });

const content = { 'DICOM/': Buffer.alloc(0), 'DICOM/a.dcm': dicom('1.1'), 'b': dicom('1.2'), 'tiny.txt': Buffer.from('hi'),
  'report.pdf': Buffer.alloc(9000, 'text') };

test('opens images in all common kinds of archives', async () => {
  for (const options of [{}, { method: 0 }, { zip64: true }, { zip64: true, method: 0 }, { comment: 'PK\x05\x06 hello' }]) {
    assert.deepStrictEqual(summary(await load(zip(content, options))), fine(2), JSON.stringify(options));
  }
});

test('unpacked data is identical', async () => {
  for (const method of [0, 8]) {
    const [entry] = await ZipReader.getEntries(ZipReader.fromBytes(zip({ a: content.b }, { method })));
    assert.deepStrictEqual(Buffer.from(await entry.read(0, entry.size)), content.b);
    assert.deepStrictEqual(Buffer.from(await entry.read(0, 132)), content.b.subarray(0, 132));
  }
});

test('opens several and nested archives together with files', async () => {
  for (const method of [0, 8]) {
    const nested = zip({ 'inner.zip': zip({ a: dicom('1.3'), b: dicom('1.4') }, { method }) }, { method });
    const result = await load(nested, zip(content), dicom('1.5'));
    assert.deepStrictEqual(summary(result), fine(5));
    assert.deepStrictEqual(result.progress.at(-1), [10, 10]);
  }
});

test('shows identical files once, but keeps different ones with the same UID', async () => {
  assert.equal((await load(zip(content), content.b, content.b)).images, 2);
  assert.equal((await load(dicom('1.1', 1), dicom('1.1', 2))).images, 2);
});

test('reports what cannot be read, and shows the rest', async () => {
  const good = dicom('1.6');
  const bad = async (data) => summary(await load(good, data));
  assert.deepStrictEqual(await bad(zip({ a: dicom('1') }, { encrypted: true })), { images: 1, failed: 0, encrypted: true });
  assert.deepStrictEqual(await bad(zip({ a: dicom('1') }, { wrongCrc: true })), { images: 1, failed: 1, encrypted: false });
  assert.deepStrictEqual(await bad(zip({ a: dicom('1') }, { method: 14 })), { images: 1, failed: 1, encrypted: false });
  assert.deepStrictEqual(await bad(zip(content).subarray(0, 300)), { images: 1, failed: 1, encrypted: false });
});

test('groups series by examination, newest first', async () => {
  const image = (study, date, series, number) => dicom(`${series}.1`, 1, { study, date, series, number });
  const { series } = await load(image('2.1', '20250101', '3.1', '1'), image('2.2', '20260101', '3.2', '5'),
    image('2.1', '20250101', '3.3', '9'), image('2.2', '20260101', '3.4', '1'), image('2.3', '', '3.5', '1'));
  assert.deepStrictEqual(series.map(s => s.name), ['3.4', '3.2', '3.1', '3.3', '3.5']);
});

test('stops at deeply nested archives', async () => {
  let archive = dicom('1.7');
  for (let i = 0; i < 4; i++) archive = zip({ a: archive });
  assert.deepStrictEqual(summary(await load(archive)), fine(1));
  assert.deepStrictEqual(summary(await load(zip({ a: archive }))), { images: 0, failed: 1, encrypted: false });
});

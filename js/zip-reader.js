/**
 * ZIP Reader
 * Reads ZIP archives with the browser's own decompression, in memory only.
 *
 * Archives, the files in them and local files all share one interface, a "source":
 * { size, read(start, end) }, where read resolves to a Uint8Array.
 * Never wrap unpacked data in a Blob: browsers may move large ones to the disk.
 */

class ZipReader {
  /**
   * Bytes needed to check the start of a packed file. Unpacks to far more than a DICOM preamble.
   */
  static START_SIZE = 4096;

  static fromFile(file) {
    return {
      size: file.size,
      read: async (start, end) => new Uint8Array(await file.slice(start, end).arrayBuffer())
    };
  }

  static fromBytes(bytes) {
    return { size: bytes.length, read: async (start, end) => bytes.subarray(start, end) };
  }

  /**
   * Check for the signature of a ZIP archive. File names are not reliable.
   */
  static isZip(start) {
    return start.length > 3 && start[0] === 0x50 && start[1] === 0x4b && start[2] === 3 && start[3] === 4;
  }

  /**
   * List the files of an archive as sources. They are only unpacked when they are read.
   */
  static async getEntries(source) {
    const directory = await this.findDirectory(source);
    const view = this.view(await source.read(directory.offset, directory.offset + directory.size));
    const entries = [];

    let position = 0;
    for (let i = 0; i < directory.count; i++) {
      if (view.getUint32(position, true) !== 0x02014b50) throw new Error('Damaged ZIP archive');
      const nameLength = view.getUint16(position + 28, true);
      const extraLength = view.getUint16(position + 30, true);
      const entry = {
        encrypted: (view.getUint16(position + 8, true) & 1) === 1,
        method: view.getUint16(position + 10, true),
        crc: view.getUint32(position + 16, true),
        packedSize: view.getUint32(position + 20, true),
        size: view.getUint32(position + 24, true),
        offset: view.getUint32(position + 42, true)
      };
      const extraStart = position + 46 + nameLength;
      this.applyZip64(entry, view, extraStart, extraStart + extraLength);

      // Folders have no content
      if (entry.size > 0) {
        entries.push({ size: entry.size, read: (start, end) => this.readEntry(source, entry, start, end) });
      }
      position = extraStart + extraLength + view.getUint16(position + 32, true);
    }
    return entries;
  }

  /**
   * Find the list of files, which is at the end of the archive
   */
  static async findDirectory(source) {
    // The end record has 22 bytes, followed by a comment of up to 65535 bytes
    const tailStart = Math.max(0, source.size - 22 - 0xffff);
    const tail = this.view(await source.read(tailStart, source.size));
    let end = tail.byteLength - 22;
    while (end >= 0 && !(tail.getUint32(end, true) === 0x06054b50
      && end + 22 + tail.getUint16(end + 20, true) <= tail.byteLength)) end--;
    if (end < 0) throw new Error('Incomplete ZIP archive');

    // Large archives, and those of some servers, have a second end record with 64-bit numbers
    if (end >= 20 && tail.getUint32(end - 20, true) === 0x07064b50) {
      const recordStart = this.getUint64(tail, end - 12);
      const record = this.view(await source.read(recordStart, recordStart + 56));
      if (record.getUint32(0, true) !== 0x06064b50) throw new Error('Damaged ZIP archive');
      return {
        count: this.getUint64(record, 32),
        size: this.getUint64(record, 40),
        offset: this.getUint64(record, 48)
      };
    }

    if (tail.getUint16(end + 4, true) !== 0) throw new Error('Split ZIP archives are not supported');
    return {
      count: tail.getUint16(end + 10, true),
      size: tail.getUint32(end + 12, true),
      offset: tail.getUint32(end + 16, true)
    };
  }

  /**
   * Replace values that do not fit into 32 bits with those from the ZIP64 extra field
   */
  static applyZip64(entry, view, start, end) {
    let position = start;
    while (position + 4 <= end) {
      const id = view.getUint16(position, true);
      const length = view.getUint16(position + 2, true);
      if (id === 1) {
        let value = position + 4;
        for (const key of ['size', 'packedSize', 'offset']) {
          if (entry[key] !== 0xffffffff) continue;
          entry[key] = this.getUint64(view, value);
          value += 8;
        }
        return;
      }
      position += 4 + length;
    }
  }

  /**
   * Unpack a file of the archive, or only its start
   */
  static async readEntry(source, entry, start, end) {
    if (entry.encrypted) {
      throw Object.assign(new Error('Password-protected ZIP archive'), { encrypted: true });
    }
    if (entry.method !== 0 && entry.method !== 8) throw new Error(`Unsupported ZIP compression: ${entry.method}`);

    const header = this.view(await source.read(entry.offset, entry.offset + 30));
    if (header.getUint32(0, true) !== 0x04034b50) throw new Error('Damaged ZIP archive');
    const dataStart = entry.offset + 30 + header.getUint16(26, true) + header.getUint16(28, true);

    const complete = end >= entry.size;
    if (!complete && entry.method === 0) return source.read(dataStart + start, dataStart + end);

    const packedSize = complete ? entry.packedSize : Math.min(entry.packedSize, this.START_SIZE);
    const packed = await source.read(dataStart, dataStart + packedSize);
    const length = complete ? entry.size : end;
    const bytes = entry.method === 0 ? packed : await this.inflate(packed, length, complete);

    // Never show an image from damaged data
    if (complete && (bytes.length !== entry.size || this.crc32(bytes) !== entry.crc)) {
      throw new Error('Damaged file in ZIP archive');
    }
    return bytes.subarray(start, end);
  }

  /**
   * Decompress to the given length. Fails if complete data has another length.
   */
  static async inflate(packed, length, complete) {
    const { readable, writable } = new DecompressionStream('deflate-raw');
    const writer = writable.getWriter();
    // Errors also arrive at the reader, which reports them
    writer.write(packed).catch(() => { });
    if (complete) writer.close().catch(() => { });

    const reader = readable.getReader();
    const bytes = new Uint8Array(length);
    let filled = 0;
    while (complete || filled < length) {
      const { value, done } = await reader.read();
      if (done) break;
      if (complete && filled + value.length > length) {
        reader.cancel().catch(() => { });
        throw new Error('Damaged file in ZIP archive');
      }
      bytes.set(value.subarray(0, length - filled), filled);
      filled += value.length;
    }
    if (!complete) reader.cancel().catch(() => { });
    if (filled < length) throw new Error('Damaged file in ZIP archive');
    return bytes;
  }

  static crc32(bytes) {
    this.crcTable ??= Uint32Array.from({ length: 256 }, (_, n) => {
      for (let bit = 0; bit < 8; bit++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
      return n;
    });
    const table = this.crcTable;
    let crc = -1;
    for (let i = 0; i < bytes.length; i++) crc = table[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return ~crc >>> 0;
  }

  static view(bytes) {
    return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }

  static getUint64(view, position) {
    return Number(view.getBigUint64(position, true));
  }
}

// Export for use
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ZipReader;
}

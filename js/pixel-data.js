/**
 * Pixel Data Decoding
 * Turns the pixel data element of a DICOM dataset into displayable values.
 *
 * Anything that is not explicitly supported throws: a clear error is better
 * than a plausible-looking but wrong medical image.
 */

class PixelData {
  static UNCOMPRESSED = ['1.2.840.10008.1.2', '1.2.840.10008.1.2.1'];
  static JPEG_LOSSLESS = ['1.2.840.10008.1.2.4.57', '1.2.840.10008.1.2.4.70'];

  /**
   * Number of frames stored in the dataset (1 for classic MR/CT files)
   */
  static getFrameCount(dataSet) {
    const frames = parseInt(dataSet.string('x00280008'), 10);
    return frames > 0 ? frames : 1;
  }

  /**
   * Decode one frame
   * @returns {{values: ArrayLike<number>, rows: number, columns: number, isRGB: boolean, inverted: boolean}}
   */
  static decode(dataSet, frameIndex = 0) {
    const rows = dataSet.uint16('x00280010');
    const columns = dataSet.uint16('x00280011');
    if (!rows || !columns) {
      throw new Error('Image dimensions are missing');
    }

    const samples = dataSet.uint16('x00280002') || 1;
    const bitsAllocated = dataSet.uint16('x00280100') || 16;
    if (bitsAllocated !== 8 && bitsAllocated !== 16) {
      throw new Error(`Unsupported bit depth: ${bitsAllocated}`);
    }

    const photometric = dataSet.string('x00280004') || (samples === 3 ? 'RGB' : 'MONOCHROME2');
    const isRGB = photometric === 'RGB' && samples === 3;
    const isGrayscale = photometric.startsWith('MONOCHROME') && samples === 1;
    if (!isRGB && !isGrayscale) {
      throw new Error(`Unsupported color format: ${photometric}`);
    }

    // Default transfer syntax when the tag is missing: Implicit VR Little Endian
    const transferSyntax = dataSet.string('x00020010') || PixelData.UNCOMPRESSED[0];
    const isCompressed = PixelData.JPEG_LOSSLESS.includes(transferSyntax);
    if (!isCompressed && !PixelData.UNCOMPRESSED.includes(transferSyntax)) {
      const name = DicomUtils.getCompressionInfo(transferSyntax).name;
      throw new Error(`Unsupported image format: ${name}`);
    }

    const count = rows * columns * samples;
    const bytes = isCompressed
      ? PixelData.decodeJpegLossless(dataSet, frameIndex)
      : PixelData.readUncompressed(dataSet, frameIndex, count * (bitsAllocated / 8));

    if (bytes.byteLength < count * (bitsAllocated / 8)) {
      throw new Error('Pixel data is incomplete');
    }

    let values = PixelData.toStoredValues(dataSet, bytes, count, bitsAllocated);

    // Planar configuration 1 (RRR..GGG..BBB) only applies to uncompressed data;
    // the JPEG decoder always returns interleaved samples
    if (isRGB && !isCompressed && dataSet.uint16('x00280006') === 1) {
      values = PixelData.interleave(values, rows * columns);
    }

    if (isGrayscale) {
      values = PixelData.applyRescale(dataSet, values);
    }

    return { values, rows, columns, isRGB, inverted: photometric === 'MONOCHROME1' };
  }

  static readUncompressed(dataSet, frameIndex, frameLength) {
    const element = dataSet.elements.x7fe00010;
    const start = frameIndex * frameLength;
    const length = Math.max(0, Math.min(frameLength, element.length - start));
    return new Uint8Array(dataSet.byteArray.buffer,
      dataSet.byteArray.byteOffset + element.dataOffset + start, length);
  }

  static decodeJpegLossless(dataSet, frameIndex) {
    const element = dataSet.elements.x7fe00010;
    const fragments = element.fragments || [];
    const frameCount = PixelData.getFrameCount(dataSet);
    let jpeg;

    if (frameCount === 1) {
      // A single frame may be split over several fragments
      jpeg = dicomParser.readEncapsulatedPixelDataFromFragments(dataSet, element, 0, fragments.length);
    } else if (fragments.length === frameCount) {
      jpeg = dicomParser.readEncapsulatedPixelDataFromFragments(dataSet, element, frameIndex, 1);
    } else if (element.basicOffsetTable && element.basicOffsetTable.length === frameCount) {
      jpeg = dicomParser.readEncapsulatedImageFrame(dataSet, element, frameIndex);
    } else {
      throw new Error('Cannot locate frames in compressed pixel data');
    }

    const decoded = new window.Decoder().decode(jpeg.buffer, jpeg.byteOffset, jpeg.byteLength);
    return new Uint8Array(decoded.buffer, decoded.byteOffset || 0, decoded.byteLength);
  }

  /**
   * Convert raw little endian bytes to numbers, honoring sign and stored bits.
   * Bits outside of "bits stored" may contain unrelated data (e.g. old overlays).
   */
  static toStoredValues(dataSet, bytes, count, bitsAllocated) {
    const bitsStored = dataSet.uint16('x00280101') || bitsAllocated;
    const highBit = dataSet.uint16('x00280102') ?? bitsStored - 1;
    const isSigned = dataSet.uint16('x00280103') === 1;
    const left = 31 - highBit;
    const right = 32 - bitsStored;

    // DataView also handles odd offsets, which typed arrays reject
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const values = new Int32Array(count);
    for (let i = 0; i < count; i++) {
      const raw = bitsAllocated === 16 ? view.getUint16(i * 2, true) : view.getUint8(i);
      values[i] = isSigned ? (raw << left) >> right : (raw << left) >>> right;
    }
    return values;
  }

  static interleave(values, pixels) {
    const result = new Int32Array(values.length);
    for (let i = 0; i < pixels; i++) {
      result[i * 3] = values[i];
      result[i * 3 + 1] = values[pixels + i];
      result[i * 3 + 2] = values[pixels * 2 + i];
    }
    return result;
  }

  /**
   * Window center/width refer to rescaled values, so rescale before windowing
   */
  static applyRescale(dataSet, values) {
    const slope = parseFloat(dataSet.string('x00281053'));
    const intercept = parseFloat(dataSet.string('x00281052'));
    const m = slope || 1;
    const b = intercept || 0;
    return m === 1 && b === 0 ? values : Float32Array.from(values, v => v * m + b);
  }

  /**
   * Window to show an image with: the one stored in it, or one based on its values
   */
  static getDefaultWindow({ windowCenter, windowWidth }, minVal, maxVal) {
    if (Number.isFinite(windowCenter) && windowWidth > 0) {
      return { center: windowCenter, width: windowWidth };
    }
    // 20% wider window for better contrast
    return { center: (maxVal + minVal) / 2, width: (maxVal - minVal) * 1.2 };
  }

  /**
   * Slider limits that suit the values of an image and include its default window
   */
  static getWindowLimits({ center, width }, minVal, maxVal) {
    const span = Math.max(maxVal - minVal, width) || 1;
    // Whole numbers, or finer for images with a small value range (e.g. 0 to 0.5)
    const decimals = Math.max(0, 2 - Math.floor(Math.log10(span)));
    const step = Number((10 ** -decimals).toFixed(decimals));
    const down = value => Number((Math.floor(value / step) * step).toFixed(decimals));
    const up = value => Number((Math.ceil(value / step) * step).toFixed(decimals));
    return {
      decimals,
      step,
      center: { min: down(Math.min(minVal, center)), max: up(Math.max(maxVal, center)) },
      width: { min: step, max: up(span * 2) }
    };
  }
}

// Export for use
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PixelData;
}

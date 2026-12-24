/**
 * DICOM Utilities
 * Provides helper functions for DICOM operations
 */

class DicomUtils {
  /**
   * Parse DICOM data using dicom-parser library
   */
  static parseDicom(arrayBuffer) {
    try {
      const dataSet = dicomParser.parseDicom(arrayBuffer);
      return dataSet;
    } catch (error) {
      window.Debug.error('Error parsing DICOM:', error);
      throw error;
    }
  }

  /**
   * Escape untrusted text (DICOM headers) for use in HTML
   */
  static escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  }

  /**
   * Extract string value from DICOM dataset
   */
  static getStringValue(dataSet, tag) {
    try {
      const element = dataSet.elements[tag];
      if (!element) return null;

      if (element.vr === 'OW' || element.vr === 'OB') {
        return null; // Binary data
      }

      let value = dataSet.string(tag);
      // dicom-parser decodes bytes as Latin-1; decode again if the file uses UTF-8
      if (value && (dataSet.string('x00080005') || '').includes('ISO_IR 192')) {
        value = new TextDecoder().decode(dataSet.byteArray.subarray(element.dataOffset, element.dataOffset + element.length));
        value = value.replace(/\0+$/, '');
      }
      return value ? value.trim() : null;
    } catch (error) {
      window.Debug.warn(`Error getting value for tag ${tag}:`, error);
      return null;
    }
  }

  /**
   * Extract number value from DICOM dataset
   */
  static getNumberValue(dataSet, tag) {
    try {
      return dataSet.floatString(tag);
    } catch (error) {
      window.Debug.warn(`Error getting numeric value for tag ${tag}:`, error);
      return null;
    }
  }

  /**
   * Format patient name (DICOM format: Last^First^Middle)
   */
  static formatPatientName(name) {
    if (!name) return 'Unknown';
    const parts = name.split('^');
    return parts.filter(p => p).reverse().join(', ');
  }

  /**
   * Format date from DICOM format (YYYYMMDD)
   */
  static formatDate(dateStr) {
    if (!dateStr || dateStr.length < 8) return dateStr;
    const year = dateStr.substring(0, 4);
    const month = dateStr.substring(4, 6);
    const day = dateStr.substring(6, 8);
    return `${day}.${month}.${year}`;
  }

  /**
   * Get pixel spacing from DICOM
   */
  static getPixelSpacing(dataSet) {
    try {
      const spacing = dataSet.string('x00280030');
      if (spacing) {
        return spacing.split('\\').map(s => parseFloat(s));
      }
    } catch (error) {
      window.Debug.warn('Error getting pixel spacing:', error);
    }
    return [1, 1];
  }

  /**
   * Helper to get Uint16 value from dataset
   */
  static getUint16(dataSet, tag) {
    try {
      return dataSet.uint16(tag);
    } catch (e) {
      // ignore
    }
    return undefined;
  }

  /**
   * Helper to get string value from dataset
   */
  static getString(dataSet, tag) {
    try {
      return dataSet.string(tag);
    } catch (e) {
      // ignore
    }
    return undefined;
  }

  /**
   * Get compression information from transfer syntax UID
   */
  static getCompressionInfo(transferSyntaxUid) {
    const compressionMap = {
      '1.2.840.10008.1.2': { name: 'Implicit VR Little Endian (Uncompressed)', isCompressed: false },
      '1.2.840.10008.1.2.1': { name: 'Explicit VR Little Endian (Uncompressed)', isCompressed: false },
      '1.2.840.10008.1.2.2': { name: 'Explicit VR Big Endian (Uncompressed)', isCompressed: false },
      '1.2.840.10008.1.2.4.50': { name: 'JPEG Baseline (Process 1)', isCompressed: true },
      '1.2.840.10008.1.2.4.51': { name: 'JPEG Extended (Process 2 & 4)', isCompressed: true },
      '1.2.840.10008.1.2.4.57': { name: 'JPEG Lossless (Process 14)', isCompressed: true },
      '1.2.840.10008.1.2.4.70': { name: 'JPEG Lossless First-Order Prediction', isCompressed: true },
      '1.2.840.10008.1.2.4.80': { name: 'JPEG-LS Lossless', isCompressed: true },
      '1.2.840.10008.1.2.4.81': { name: 'JPEG-LS Lossy', isCompressed: true },
      '1.2.840.10008.1.2.4.90': { name: 'JPEG 2000 Lossless', isCompressed: true },
      '1.2.840.10008.1.2.4.91': { name: 'JPEG 2000 Lossy', isCompressed: true },
      '1.2.840.10008.1.2.5': { name: 'RLE Lossless', isCompressed: true }
    };

    return compressionMap[transferSyntaxUid] || {
      name: `Unknown (${transferSyntaxUid})`,
      isCompressed: transferSyntaxUid && transferSyntaxUid.includes('.4.') || transferSyntaxUid.includes('.5.')
    };
  }

  /**
   * Get window level and width for display
   */
  static getWindowSettings(dataSet) {
    try {
      // Window Center (0028,1050) and Window Width (0028,1051)
      const centerStr = dataSet.string('x00281050');
      const widthStr = dataSet.string('x00281051');

      // These can be multi-valued (backslash separated), use first value
      const windowCenter = centerStr ? parseFloat(centerStr.split('\\')[0]) : null;
      const windowWidth = widthStr ? parseFloat(widthStr.split('\\')[0]) : null;

      return { windowCenter, windowWidth };
    } catch (error) {
      window.Debug.warn('Error getting window settings:', error);
      return { windowCenter: null, windowWidth: null };
    }
  }

  /**
   * Validate if file is likely DICOM format
   */
  static isDicomFile(data) {
    // Handle both ArrayBuffer and Uint8Array
    let arrayBuffer = data;
    if (data instanceof Uint8Array) {
      arrayBuffer = data.buffer;
    }

    if (arrayBuffer.byteLength < 132) return false;

    // Check for DICM magic bytes at offset 128
    const view = new Uint8Array(arrayBuffer, 128, 4);
    const magic = String.fromCharCode(...view);

    return magic === 'DICM';
  }

  /**
   * Calculate image statistics for display
   */
  static getImageStats(pixelData, rows, columns) {
    if (!pixelData || pixelData.length === 0) {
      return { min: 0, max: 0, mean: 0 };
    }

    let min = pixelData[0];
    let max = pixelData[0];
    let sum = 0;

    for (let i = 0; i < pixelData.length; i++) {
      const val = pixelData[i];
      if (val < min) min = val;
      if (val > max) max = val;
      sum += val;
    }

    return {
      min: Math.round(min),
      max: Math.round(max),
      mean: Math.round(sum / pixelData.length)
    };
  }
}

// Export for use
if (typeof module !== 'undefined' && module.exports) {
  module.exports = DicomUtils;
}

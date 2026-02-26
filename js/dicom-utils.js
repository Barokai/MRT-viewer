/**
 * DICOM Utilities
 * Provides helper functions for DICOM operations
 */

class DicomUtils {
  /**
   * Read DICOM file as ArrayBuffer
   */
  static async readDicomFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  }

  /**
   * Fetch DICOM file from URL
   */
  static async fetchDicomFile(url) {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to fetch ${url}: ${response.statusText}`);
      }
      const arrayBuffer = await response.arrayBuffer();
      // Convert ArrayBuffer to Uint8Array for dicom-parser
      return new Uint8Array(arrayBuffer);
    } catch (error) {
      window.Debug.error('Error fetching DICOM file:', error);
      throw error;
    }
  }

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
   * Extract string value from DICOM dataset
   */
  static getStringValue(dataSet, tag) {
    try {
      const element = dataSet.elements[tag];
      if (!element) return null;

      if (element.vr === 'OW' || element.vr === 'OB') {
        return null; // Binary data
      }

      const value = dataSet.string(tag);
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
   * Get image dimensions from DICOM
   */
  static getImageDimensions(dataSet) {
    try {
      let rows = 0;
      let columns = 0;

      // Try accessing elements directly using dicom-parser's byteArray
      try {
        const rowsElement = dataSet.elements['x00280010'];
        const colsElement = dataSet.elements['x00280011'];

        if (rowsElement && colsElement && dataSet.byteArray) {
          // Extract integer values from the elements using byteArray.buffer
          const rowsView = new Uint16Array(dataSet.byteArray.buffer, rowsElement.dataOffset, 1);
          const colsView = new Uint16Array(dataSet.byteArray.buffer, colsElement.dataOffset, 1);

          rows = rowsView[0];
          columns = colsView[0];

          // Check for compression and bit depth info
          const bitsAllocated = this.getUint16(dataSet, 'x00280100');
          const bitsStored = this.getUint16(dataSet, 'x00280101');
          const highBit = this.getUint16(dataSet, 'x00280102');
          const pixelRep = this.getUint16(dataSet, 'x00280103');
          const transferSyntax = this.getString(dataSet, 'x00020010');
          const samplesPerPixel = this.getUint16(dataSet, 'x00280002');

          window.Debug.log('Extracted dimensions from elements:', {
            rows,
            columns,
            bitsAllocated,
            bitsStored,
            highBit,
            pixelRepresentation: pixelRep,
            samplesPerPixel,
            transferSyntax
          });

          window.Debug.log('Transfer Syntax UID:', transferSyntax);

          // Check compression type
          if (transferSyntax) {
            const compressionInfo = this.getCompressionInfo(transferSyntax);
            window.Debug.log('Compression info:', compressionInfo);

            // JPEG Lossless (1.2.840.10008.1.2.4.70) is supported via jpeg-lossless-decoder-js
            if (compressionInfo.isCompressed && transferSyntax !== '1.2.840.10008.1.2.4.70') {
              console.warn('⚠️ UNSUPPORTED COMPRESSION DETECTED');
              console.warn(`Compression: ${compressionInfo.name}`);
              console.warn('This viewer supports: Uncompressed and JPEG Lossless (1.2.840.10008.1.2.4.70)');
              console.warn('Other compressed formats may not display correctly.');
            } else if (transferSyntax === '1.2.840.10008.1.2.4.70') {
              window.Debug.info('✓ JPEG Lossless compression detected');
            }
          }
        }
      } catch (e) {
        window.Debug.warn('Direct element access failed:', e);
      }

      // Validate dimensions
      if (isNaN(rows) || isNaN(columns) || rows < 64 || columns < 64 || rows > 4096 || columns > 4096) {
        window.Debug.warn('Invalid or missing dimensions, using defaults: rows=512, columns=512');
        rows = 512;
        columns = 512;
      }

      return { rows, columns };
    } catch (error) {
      window.Debug.warn('Error getting image dimensions:', error);
      return { rows: 512, columns: 512 };
    }
  }

  /**
   * Helper to get Uint16 value from dataset
   */
  static getUint16(dataSet, tag) {
    try {
      const element = dataSet.elements[tag];
      if (element && dataSet.byteArray) {
        const view = new Uint16Array(dataSet.byteArray.buffer, element.dataOffset, 1);
        return view[0];
      }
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
      const element = dataSet.elements[tag];
      if (element && dataSet.byteArray) {
        const view = new Uint8Array(dataSet.byteArray.buffer, element.dataOffset, element.length);
        return String.fromCharCode.apply(null, view).trim();
      }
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
   * Scan directory structure for DICOM series
   * Expected structure: SERIES/000001/, SERIES/000002/, etc.
   */
  static async scanSeriesDirectory(basePath = 'SERIES/') {
    const series = [];

    try {
      // Try to fetch index or scan directory
      // For static sites, we rely on manual SERIES folder setup
      window.Debug.log('Scanning for series in:', basePath);

      // Attempt to fetch a directory listing (if server supports it)
      try {
        const response = await fetch(basePath);
        const html = await response.text();
        // Parse HTML to find series folders (000001, 000002, etc.)
        const seriesMatch = html.match(/href="(\d{6})\/"/g);
        if (seriesMatch) {
          return seriesMatch.map(m => m.match(/(\d{6})/)[1]);
        }
      } catch (e) {
        window.Debug.warn('Directory listing not supported, using fallback');
      }

      // Fallback: return common series numbers
      // User should manually configure or place SERIES folder
      return [];
    } catch (error) {
      window.Debug.error('Error scanning series directory:', error);
      return [];
    }
  }

  /**
   * List DICOM files in a series folder
   */
  static async listSeriesFiles(seriesPath) {
    const files = [];

    try {
      const response = await fetch(seriesPath);
      if (!response.ok) return files;

      const html = await response.text();
      // Parse HTML to find image files
      const fileMatches = html.match(/href="(\d+)"/g);

      if (fileMatches) {
        return fileMatches
          .map(m => m.match(/href="([^"]+)"/)[1])
          .filter(f => !f.includes('/'))
          .sort((a, b) => parseInt(a) - parseInt(b));
      }
    } catch (error) {
      window.Debug.warn(`Error listing files in ${seriesPath}:`, error);
    }

    return files;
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

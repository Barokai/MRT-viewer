/**
 * DICOM Loader and Manager
 * Handles loading and managing DICOM image series
 */

class DicomLoader {
  constructor() {
    this.series = new Map();
    this.currentSeries = null;
    this.currentImages = [];
    this.currentIndex = 0;
    this.windowCenter = 0;
    this.windowWidth = 400;
  }

  /**
   * Initialize Cornerstone with canvas element
   */
  async initializeCornerstone(canvas) {
    try {
      // Enable Cornerstone for the canvas
      if (window.cornerstone && window.cornerstone.enable) {
        window.cornerstone.enable(canvas);
        window.Debug.log('Cornerstone initialized successfully');
      } else {
        window.Debug.warn('Cornerstone library not fully loaded, proceeding with fallback rendering');
      }
      return true;
    } catch (error) {
      window.Debug.error('Error initializing Cornerstone:', error);
      // Continue anyway - we have fallback rendering
      return false;
    }
  }

  /**
   * Check if DICOM object is a displayable image
   */
  isImageObject(dataSet) {
    // Check modality - exclude Structured Reports
    const modality = DicomUtils.getString(dataSet, 'x00080060');
    if (modality === 'SR' || modality === 'PR') {
      return false;
    }

    // Check SOP Class UID - must be an image storage type
    const sopClassUID = DicomUtils.getString(dataSet, 'x00080016');
    if (sopClassUID) {
      // Structured Report Storage classes (88.x)
      if (sopClassUID.includes('1.2.840.10008.5.1.4.1.1.88')) {
        return false;
      }
      // Presentation State Storage
      if (sopClassUID.includes('1.2.840.10008.5.1.4.1.1.11')) {
        return false;
      }
    }

    // Check if pixel data element exists
    const hasPixelData = dataSet.elements && dataSet.elements['x7fe00010'];
    return hasPixelData;
  }

  /**
   * Parse one local file. Returns one image object per frame, or an empty
   * array if the file is not a DICOM image (viewer software, reports, DICOMDIR).
   */
  async readFile(file) {
    // Only look at the header first, media folders often contain large other files
    const header = await file.slice(0, 132).arrayBuffer();
    if (!DicomUtils.isDicomFile(header)) return [];

    const dataSet = DicomUtils.parseDicom(new Uint8Array(await file.arrayBuffer()));
    if (!this.isImageObject(dataSet)) return [];

    const metadata = this.extractMetadata(dataSet);
    const frameCount = PixelData.getFrameCount(dataSet);
    return Array.from({ length: frameCount }, (_, frameIndex) => ({ dataSet, metadata, frameIndex }));
  }

  /**
   * Extract relevant metadata from DICOM dataset
   */
  extractMetadata(dataSet) {
    const tags = {
      // Patient Info (from pcmv.ini)
      patientName: 'x00100010',
      patientID: 'x00100020',
      patientBirthDate: 'x00100030',
      patientSex: 'x00100040',
      patientAge: 'x00101010',
      patientWeight: 'x00101030',

      // Study Info
      studyDate: 'x00080020',
      studyTime: 'x00080030',
      studyDescription: 'x00081030',
      studyInstanceUID: 'x0020000d',
      studyID: 'x00200010',
      accessionNumber: 'x00080050',
      referringPhysician: 'x00080090',

      // Series Info
      seriesDate: 'x00080021',
      seriesTime: 'x00080031',
      seriesDescription: 'x0008103e',
      seriesInstanceUID: 'x0020000e',
      seriesNumber: 'x00200011',
      modality: 'x00080060',
      bodyPartExamined: 'x00180015',

      // Image Info
      instanceNumber: 'x00200013',
      sliceLocation: 'x00201041',
      sliceThickness: 'x00180050',
      imagePosition: 'x00200032',
      imageOrientation: 'x00200037',
      samplesPerPixel: 'x00280002',
      rows: 'x00280010',
      columns: 'x00280011',
      bitsAllocated: 'x00280100',
      bitsStored: 'x00280101',
      pixelRepresentation: 'x00280103',

      // Window/Level (correct tags: 0028,1050 and 0028,1051)
      windowCenter: 'x00281050',
      windowWidth: 'x00281051',

      // Patient Position
      patientPosition: 'x00185100',

      // Additional overlay information from pcmv.ini
      imageType: 'x00080008',
      institution: 'x00080080',
      stationName: 'x00081010'
    };

    const metadata = {};

    for (const [key, tag] of Object.entries(tags)) {
      const value = DicomUtils.getStringValue(dataSet, tag);
      if (value) {
        // Apply formatting for specific fields
        if (key.includes('Date')) {
          metadata[key] = DicomUtils.formatDate(value);
        } else if (key === 'patientName') {
          metadata[key] = DicomUtils.formatPatientName(value);
        } else {
          metadata[key] = value;
        }
      }
    }

    return metadata;
  }

  /**
   * Read local files, group the images by series and replace the current study.
   * The current study is kept if no image is found.
   */
  async loadFiles(files, onProgress = () => { }) {
    const groups = new Map();
    let failed = 0;

    for (let i = 0; i < files.length; i++) {
      onProgress(i + 1, files.length);
      try {
        for (const image of await this.readFile(files[i])) {
          const uid = image.metadata.seriesInstanceUID || 'unknown';
          if (!groups.has(uid)) groups.set(uid, []);
          groups.get(uid).push(image);
        }
      } catch (error) {
        failed++;
        window.Debug.warn('Failed to read a DICOM file:', error);
      }
    }

    if (groups.size === 0) return { series: [], failed };

    const number = (value) => parseInt(value, 10) || 0;
    const series = Array.from(groups, ([uid, images]) => {
      // Array.sort is stable, so frames of one file stay in order
      images.sort((a, b) => number(a.metadata.instanceNumber) - number(b.metadata.instanceNumber));
      const info = images[0].metadata;
      const label = `Series ${info.seriesNumber || '?'}`;
      return { name: uid, label, images, description: info.seriesDescription || label };
    });
    series.sort((a, b) =>
      number(a.images[0].metadata.seriesNumber) - number(b.images[0].metadata.seriesNumber));

    this.clear();
    series.forEach(s => this.series.set(s.name, s));
    return { series, failed };
  }

  /**
   * Forget all loaded data
   */
  clear() {
    this.series.clear();
    this.currentSeries = null;
    this.currentImages = [];
    this.currentIndex = 0;
    this.resetWindow();
  }

  /**
   * Get all loaded series
   */
  getAllSeries() {
    return Array.from(this.series.values());
  }

  /**
   * Select a series for viewing
   */
  selectSeries(seriesName) {
    const series = this.series.get(seriesName);
    if (!series) {
      window.Debug.error(`Series ${seriesName} not found`);
      return false;
    }

    this.currentSeries = series;
    this.currentImages = series.images;
    this.currentIndex = 0;

    window.Debug.log(`Selected series: ${seriesName} (${this.currentImages.length} images)`);
    return true;
  }

  /**
   * Get current image
   */
  getCurrentImage() {
    if (this.currentIndex >= 0 && this.currentIndex < this.currentImages.length) {
      return this.currentImages[this.currentIndex];
    }
    return null;
  }

  /**
   * Navigate to specific image index
   */
  goToImage(index) {
    if (index >= 0 && index < this.currentImages.length) {
      this.currentIndex = index;
      return true;
    }
    return false;
  }

  /**
   * Go to next image
   */
  nextImage() {
    if (this.currentIndex < this.currentImages.length - 1) {
      this.currentIndex++;
      return true;
    }
    return false;
  }

  /**
   * Go to previous image
   */
  previousImage() {
    if (this.currentIndex > 0) {
      this.currentIndex--;
      return true;
    }
    return false;
  }

  /**
   * Get current image index
   */
  getCurrentIndex() {
    return this.currentIndex;
  }

  /**
   * Get total images in current series
   */
  getTotalImages() {
    return this.currentImages.length;
  }

  /**
   * Get patient, series and slice information of the current image
   */
  getPatientInfo() {
    return this.getCurrentImage()?.metadata || null;
  }

  /**
   * Set window level and width
   */
  setWindow(windowCenter, windowWidth) {
    this.windowCenter = windowCenter;
    this.windowWidth = windowWidth;
  }

  /**
   * Get window level and width
   */
  getWindow() {
    return {
      center: this.windowCenter,
      width: this.windowWidth
    };
  }

  /**
   * Reset window to default
   */
  resetWindow() {
    this.windowCenter = 0;
    this.windowWidth = 400;
  }
}

// Export for use
if (typeof module !== 'undefined' && module.exports) {
  module.exports = DicomLoader;
}

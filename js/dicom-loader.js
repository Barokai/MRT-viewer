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
   * Load a single DICOM image from URL
   */
  async loadDicomImage(imageUrl) {
    try {
      const canvas = document.getElementById('dicomCanvas');

      // Fetch the DICOM file
      const arrayBuffer = await DicomUtils.fetchDicomFile(imageUrl);

      // Validate it's DICOM
      if (!DicomUtils.isDicomFile(arrayBuffer)) {
        throw new Error('File is not a valid DICOM file');
      }

      // Parse DICOM data
      const dataSet = DicomUtils.parseDicom(arrayBuffer);

      // Check if it's a displayable image
      if (!this.isImageObject(dataSet)) {
        const modality = DicomUtils.getString(dataSet, 'x00080060');
        const sopClass = DicomUtils.getString(dataSet, 'x00080016');
        throw new Error(`Not a displayable image (Modality: ${modality}, SOP Class: ${sopClass})`);
      }

      // Create image object for rendering
      const imageObject = {
        url: imageUrl,
        arrayBuffer: arrayBuffer,
        dataSet: dataSet,
        metadata: this.extractMetadata(dataSet)
      };

      return imageObject;
    } catch (error) {
      window.Debug.error('Error loading DICOM image:', error);
      throw error;
    }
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
   * Load a series of DICOM images
   */
  async loadSeries(seriesName, imageFiles, basePath = 'SERIES/') {
    try {
      const seriesPath = `${basePath}${seriesName}/`;
      const images = [];
      let patientInfo = null;

      window.Debug.log(`Loading series ${seriesName}...`);

      for (let i = 0; i < imageFiles.length; i++) {
        const fileName = imageFiles[i];
        const filePath = seriesPath + fileName;

        try {
          const imageObj = await this.loadDicomImage(filePath);
          images.push(imageObj);

          // Store patient info from first image
          if (!patientInfo) {
            patientInfo = imageObj.metadata;
          }
        } catch (error) {
          // Silently skip non-image DICOM objects (SR, PR, etc.)
          if (error.message.includes('Not a displayable image')) {
            window.Debug.log(`Skipping non-image DICOM object: ${fileName}`);
          } else {
            window.Debug.warn(`Failed to load ${filePath}:`, error);
          }
          // Continue loading other images
        }
      }

      if (images.length === 0) {
        throw new Error(`No valid DICOM images found in series ${seriesName}`);
      }

      this.series.set(seriesName, {
        name: seriesName,
        images: images,
        patientInfo: patientInfo,
        description: patientInfo?.seriesDescription || `Series ${seriesName}`
      });

      window.Debug.log(`Successfully loaded ${images.length} images for series ${seriesName}`);
      return this.series.get(seriesName);
    } catch (error) {
      window.Debug.error(`Error loading series ${seriesName}:`, error);
      throw error;
    }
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
   * Get patient information from current series
   */
  getPatientInfo() {
    if (this.currentSeries) {
      return this.currentSeries.patientInfo;
    }
    return null;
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

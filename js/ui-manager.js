/**
 * UI Manager
 * Handles all UI interactions and updates
 */

class UIManager {
  constructor(dicomLoader) {
    this.loader = dicomLoader;
    this.canvas = document.getElementById('dicomCanvas');
    this.seriesGrid = document.getElementById('seriesGrid');
    this.patientDetails = document.getElementById('patientDetails');
    this.imageCounter = document.getElementById('imageCounter');
    this.imageInfo = document.getElementById('imageInfo');
    this.loadingSpinner = document.getElementById('loadingSpinner');

    this.prevBtn = document.getElementById('prevBtn');
    this.nextBtn = document.getElementById('nextBtn');
    this.imageSlider = document.getElementById('imageSlider');
    this.resetBtn = document.getElementById('resetBtn');

    this.windowLevelInput = document.getElementById('windowLevel');
    this.windowLevelValue = document.getElementById('windowLevelValue');
    this.windowWidthInput = document.getElementById('windowWidth');
    this.windowWidthValue = document.getElementById('windowWidthValue');

    // Fullscreen elements
    this.fullscreenBtn = document.getElementById('fullscreenBtn');
    this.fullscreenOverlay = document.getElementById('fullscreenOverlay');
    this.fullscreenCanvas = document.getElementById('fullscreenCanvas');
    this.fullscreenBackBtn = document.getElementById('fullscreenBackBtn');
    this.fullscreenPrevBtn = document.getElementById('fullscreenPrevBtn');
    this.fullscreenNextBtn = document.getElementById('fullscreenNextBtn');
    this.fullscreenCounter = document.getElementById('fullscreenCounter');
    this.fullscreenSeriesInfo = document.getElementById('fullscreenSeriesInfo');

    // Info modal elements
    this.infoLink = document.getElementById('infoLink');
    this.infoModal = document.getElementById('infoModal');
    this.closeModal = document.getElementById('closeModal');

    // Overlay toggle
    this.overlayToggle = document.getElementById('overlayToggle');
    this.fullscreenOverlayToggle = document.getElementById('fullscreenOverlayToggle');
    this.fullscreenOverlayLayer = document.getElementById('fullscreenOverlayLayer');
    this.showOverlay = false;

    // Fullscreen state
    this.isFullscreen = false;
    this.fullscreenZoom = 1;
    this.fullscreenPan = { x: 0, y: 0 };

    this.setupEventListeners();
  }

  /**
   * Setup all event listeners
   */
  setupEventListeners() {
    // Navigation buttons
    this.prevBtn.addEventListener('click', () => this.handlePreviousImage());
    this.nextBtn.addEventListener('click', () => this.handleNextImage());

    // Image slider
    this.imageSlider.addEventListener('input', (e) => this.handleSliderChange(e));

    // Reset button
    this.resetBtn.addEventListener('click', () => this.handleReset());

    // Window controls
    this.windowLevelInput.addEventListener('input', (e) => this.handleWindowLevelChange(e));
    this.windowWidthInput.addEventListener('input', (e) => this.handleWindowWidthChange(e));

    // Fullscreen button
    this.fullscreenBtn.addEventListener('click', () => this.enterFullscreen());

    // Fullscreen navigation
    this.fullscreenBackBtn.addEventListener('click', () => this.exitFullscreen());
    this.fullscreenPrevBtn.addEventListener('click', () => {
      if (this.loader.previousImage()) {
        this.updateFullscreenDisplay();
      }
    });
    this.fullscreenNextBtn.addEventListener('click', () => {
      if (this.loader.nextImage()) {
        this.updateFullscreenDisplay();
      }
    });

    // Info modal
    this.infoLink.addEventListener('click', (e) => {
      e.preventDefault();
      this.openInfoModal();
    });
    this.closeModal.addEventListener('click', () => this.closeInfoModal());
    this.infoModal.addEventListener('click', (e) => {
      if (e.target === this.infoModal) {
        this.closeInfoModal();
      }
    });

    // Overlay toggle
    this.overlayToggle.addEventListener('change', (e) => {
      this.showOverlay = e.target.checked;
      // Sync with fullscreen toggle
      this.fullscreenOverlayToggle.checked = e.target.checked;
      if (this.isFullscreen) {
        this.updateFullscreenDisplay();
      } else {
        this.updateImage();
      }
    });

    // Fullscreen overlay toggle
    this.fullscreenOverlayToggle.addEventListener('change', (e) => {
      this.showOverlay = e.target.checked;
      // Sync with main toggle
      this.overlayToggle.checked = e.target.checked;
      this.updateFullscreenDisplay();
    });

    // Keyboard controls
    document.addEventListener('keydown', (e) => this.handleKeyboard(e));

    // Mouse wheel on canvas
    this.canvas.addEventListener('wheel', (e) => this.handleMouseWheel(e));

    // Touch controls for mobile
    this.setupTouchControls();

    // Fullscreen zoom and pan
    this.setupFullscreenControls();
  }

  /**
   * Handle previous image button
   */
  handlePreviousImage() {
    if (this.loader.previousImage()) {
      this.updateDisplay();
    }
  }

  /**
   * Handle next image button
   */
  handleNextImage() {
    if (this.loader.nextImage()) {
      this.updateDisplay();
    }
  }

  /**
   * Handle slider change
   */
  handleSliderChange(event) {
    const index = parseInt(event.target.value);
    if (this.loader.goToImage(index)) {
      this.updateDisplay();
    }
  }

  /**
   * Handle window level change
   */
  handleWindowLevelChange(event) {
    const value = parseInt(event.target.value);
    this.loader.setWindow(value, this.loader.getWindow().width);
    this.windowLevelValue.textContent = value;
    this.updateImage();
  }

  /**
   * Handle window width change
   */
  handleWindowWidthChange(event) {
    const value = parseInt(event.target.value);
    this.loader.setWindow(this.loader.getWindow().center, value);
    this.windowWidthValue.textContent = value;
    this.updateImage();
  }

  /**
   * Handle keyboard input
   */
  handleKeyboard(event) {
    switch (event.key) {
      case 'ArrowUp':
        event.preventDefault();
        if (this.isFullscreen) {
          if (this.loader.previousImage()) {
            this.updateFullscreenDisplay();
          }
        } else {
          this.handlePreviousImage();
        }
        break;
      case 'ArrowDown':
        event.preventDefault();
        if (this.isFullscreen) {
          if (this.loader.nextImage()) {
            this.updateFullscreenDisplay();
          }
        } else {
          this.handleNextImage();
        }
        break;
      case 'ArrowLeft':
        event.preventDefault();
        if (this.isFullscreen) {
          if (this.loader.previousImage()) {
            this.updateFullscreenDisplay();
          }
        } else {
          this.handlePreviousImage();
        }
        break;
      case 'ArrowRight':
        event.preventDefault();
        if (this.isFullscreen) {
          if (this.loader.nextImage()) {
            this.updateFullscreenDisplay();
          }
        } else {
          this.handleNextImage();
        }
        break;
      case 'r':
      case 'R':
        this.handleReset();
        break;
      case 'f':
      case 'F':
        if (this.isFullscreen) {
          this.exitFullscreen();
        } else {
          this.enterFullscreen();
        }
        break;
      case 'Escape':
        if (this.isFullscreen) {
          this.exitFullscreen();
        }
        break;
    }
  }

  /**
   * Handle mouse wheel on image
   */
  handleMouseWheel(event) {
    event.preventDefault();

    if (event.deltaY > 0) {
      this.handleNextImage();
    } else {
      this.handlePreviousImage();
    }
  }

  /**
   * Setup touch controls for mobile
   */
  setupTouchControls() {
    let touchStartX = 0;
    let touchStartY = 0;

    this.canvas.addEventListener('touchstart', (e) => {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, false);

    this.canvas.addEventListener('touchend', (e) => {
      const touchEndX = e.changedTouches[0].clientX;
      const touchEndY = e.changedTouches[0].clientY;
      const diffX = touchStartX - touchEndX;
      const diffY = touchStartY - touchEndY;

      const threshold = 50;

      // Determine if swipe is more horizontal or vertical
      if (Math.abs(diffX) > Math.abs(diffY)) {
        // Horizontal swipe
        if (diffX > threshold) {
          // Swipe left - next image
          this.handleNextImage();
        } else if (diffX < -threshold) {
          // Swipe right - previous image
          this.handlePreviousImage();
        }
      } else {
        // Vertical swipe
        if (diffY > threshold) {
          this.handleNextImage();
        } else if (diffY < -threshold) {
          this.handlePreviousImage();
        }
      }
    }, false);
  }

  /**
   * Handle reset button
   */
  handleReset() {
    this.loader.resetWindow();
    this.windowLevelInput.value = 0;
    this.windowLevelValue.textContent = 0;
    this.windowWidthInput.value = 400;
    this.windowWidthValue.textContent = 400;
    this.updateImage();
  }

  /**
   * Render series thumbnails
   */
  async renderSeriesThumbnails(series) {
    this.seriesGrid.innerHTML = '';

    for (const s of series) {
      const item = document.createElement('div');
      item.className = 'series-item';
      item.dataset.series = s.name;

      const label = document.createElement('div');
      label.className = 'series-item-label';

      const titleDiv = document.createElement('div');
      titleDiv.textContent = `Series ${s.name}`;

      const countDiv = document.createElement('div');
      countDiv.className = 'series-item-count';
      countDiv.textContent = `${s.images.length} images`;

      label.appendChild(titleDiv);
      label.appendChild(countDiv);
      item.appendChild(label);

      item.addEventListener('click', () => this.selectSeries(s.name));

      this.seriesGrid.appendChild(item);
    }
  }

  /**
   * Select a series
   */
  async selectSeries(seriesName) {
    // Update active state
    document.querySelectorAll('.series-item').forEach(item => {
      item.classList.remove('active');
    });
    document.querySelector(`[data-series="${seriesName}"]`).classList.add('active');

    // Load series
    if (this.loader.selectSeries(seriesName)) {
      this.updateDisplay();
    }
  }

  /**
   * Update the entire display
   */
  updateDisplay() {
    this.updateImage();
    this.updatePatientInfo();
    this.updateImageCounter();
    this.updateSlider();
    this.updateButtonStates();
  }

  /**
   * Update image canvas
   */
  updateImage() {
    const image = this.loader.getCurrentImage();

    if (!image) {
      this.canvas.getContext('2d').clearRect(0, 0, this.canvas.width, this.canvas.height);
      return;
    }

    this.showSpinner(true);

    // Simulate rendering DICOM image
    // In production, this would use Cornerstone.js with proper DICOM rendering
    this.renderDicomImage(this.canvas, image);
  }

  /**
   * Render DICOM image to canvas
   */
  renderDicomImage(canvas, imageObj) {
    const ctx = canvas.getContext('2d');
    const { dataSet, arrayBuffer } = imageObj;

    try {
      // Attach the underlying ArrayBuffer from the Uint8Array to dataSet
      // fetchDicomFile returns Uint8Array, we need .buffer for typed array creation
      dataSet.arrayBuffer = arrayBuffer.buffer || arrayBuffer;

      // Get DICOM-specified window settings
      const dicomWindowSettings = DicomUtils.getWindowSettings(dataSet);
      window.Debug.log('DICOM window settings:', dicomWindowSettings);

      // Extract pixel data first
      let dims = DicomUtils.getImageDimensions(dataSet);
      const pixelData = this.extractPixelData(dataSet, dims);

      if (!pixelData || pixelData.length === 0) {
        throw new Error('No pixel data found');
      }

      // If dimensions seem wrong, calculate from pixel data
      const actualPixels = pixelData.length;
      if (isNaN(dims.rows) || isNaN(dims.columns) || dims.rows < 64 || dims.columns < 64) {
        // Try common medical image sizes
        const possibleDims = [256, 512, 1024];
        let found = false;

        for (const dim of possibleDims) {
          if (actualPixels === dim * dim) {
            dims = { rows: dim, columns: dim };
            found = true;
            window.Debug.log('Calculated dimensions from pixel data:', dims);
            break;
          }
        }

        if (!found) {
          // Default to square root approximation
          const approxDim = Math.floor(Math.sqrt(actualPixels));
          dims = { rows: approxDim, columns: approxDim };
          window.Debug.log('Using square root approximation for dimensions:', dims);
        }
      }

      // Validate final dimensions
      if (dims.rows < 64 || dims.columns < 64 || dims.rows > 4096 || dims.columns > 4096) {
        throw new Error(`Invalid dimensions: ${dims.rows} x ${dims.columns}`);
      }

      // Set canvas size
      canvas.width = dims.columns;
      canvas.height = dims.rows;

      // Get window settings for display
      const windowSettings = this.loader.getWindow();

      // Apply windowing and render
      this.renderPixelData(ctx, pixelData, dims, windowSettings, dicomWindowSettings);

      // Update info
      const meta = imageObj.metadata;
      const infoText = `${dims.columns}×${dims.rows} | WL: ${windowSettings.center} WW: ${windowSettings.width}`;
      this.imageInfo.textContent = infoText;

      this.showSpinner(false);
    } catch (error) {
      window.Debug.error('Error rendering image:', error);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#888';
      ctx.font = '12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('Error rendering image', canvas.width / 2, canvas.height / 2);
      this.showSpinner(false);
    }
  }

  /**
   * Extract pixel data from DICOM dataset
   */
  extractPixelData(dataSet, dims) {
    try {
      if (!dataSet || !dataSet.elements) {
        window.Debug.warn('Invalid dataset structure');
        return null;
      }

      const pixelDataElement = dataSet.elements['x7fe00010'];

      if (!pixelDataElement) {
        window.Debug.warn('No pixel data element found');

        // Log diagnostic info about the DICOM object
        const sopClassUID = DicomUtils.getString(dataSet, 'x00080016');
        const modality = DicomUtils.getString(dataSet, 'x00080060');
        const imageType = DicomUtils.getString(dataSet, 'x00080008');

        window.Debug.log('DICOM Object Info:', {
          sopClassUID,
          modality,
          imageType,
          availableElements: Object.keys(dataSet.elements).length
        });

        // Log some common image-related tags to see what's available
        const tags = ['x00280010', 'x00280011', 'x00280100', 'x7fe00010', 'x7fe01010'];
        window.Debug.log('Image-related tags:', tags.map(tag => ({
          tag,
          present: !!dataSet.elements[tag]
        })));

        return null;
      }

      window.Debug.log('Pixel data element found:', {
        dataOffset: pixelDataElement.dataOffset,
        length: pixelDataElement.length,
        vr: pixelDataElement.vr
      });

      const dataOffset = pixelDataElement.dataOffset;
      const dataLength = pixelDataElement.length;

      if (dataOffset === undefined || dataLength === 0) {
        window.Debug.warn('Invalid pixel data offset or length', { dataOffset, dataLength });
        return null;
      }

      // Check if compressed
      const transferSyntax = DicomUtils.getString(dataSet, 'x00020010');
      const compressionInfo = DicomUtils.getCompressionInfo(transferSyntax);

      window.Debug.log('Transfer syntax:', transferSyntax, 'Compressed:', compressionInfo.isCompressed);

      // Use the buffer from dicom-parser's byteArray
      const buffer = dataSet.byteArray ? dataSet.byteArray.buffer : (dataSet.arrayBuffer || null);

      window.Debug.log('ArrayBuffer info:', {
        arrayBufferByteLength: buffer ? buffer.byteLength : 'no buffer',
        offsetValid: buffer && (dataOffset + dataLength <= buffer.byteLength)
      });

      if (!buffer) {
        window.Debug.warn('No buffer available in dataSet');
        return null;
      }

      let pixelData = null;

      // Handle compressed pixel data
      if (compressionInfo.isCompressed) {
        window.Debug.log('Attempting to decompress JPEG Lossless data...');

        try {
          // DICOM encapsulated pixel data has fragments with item tags
          // Format: (FFFE,E000) offset table with length 0, then (FFFE,E000) items with JPEG data
          const view = new DataView(buffer, dataOffset, dataLength);
          let offset = 0;
          let fragments = [];

          window.Debug.log('Parsing encapsulated pixel data...');

          // Parse encapsulated format
          while (offset < dataLength - 8) {
            const tag = view.getUint16(offset, true);
            const group = view.getUint16(offset + 2, true);
            offset += 4;

            window.Debug.log(`Offset ${offset - 4}: tag=0x${tag.toString(16).padStart(4, '0')}, group=0x${group.toString(16).padStart(4, '0')}`);

            // Look for Item tags (0xFFFE, 0xE000) or Sequence Delimiter (0xFFFE, 0xE0DD)
            if (tag === 0xFFFE && group === 0xE000) {
              // Item tag - read length
              const length = view.getUint32(offset, true);
              offset += 4;

              window.Debug.log(`  Item length: ${length} bytes`);

              if (length === 0) {
                // This is the offset table (first item) - skip it
                window.Debug.log('  Skipping offset table');
                continue;
              }

              if (length > 0 && length < dataLength && offset + length <= dataLength) {
                // Extract this fragment
                const fragment = new Uint8Array(buffer, dataOffset + offset, length);

                // Check if this looks like JPEG (starts with 0xFF)
                if (fragment[0] === 0xFF) {
                  fragments.push(fragment);
                  window.Debug.log(`  Found JPEG fragment ${fragments.length}:`, length, 'bytes');
                }

                offset += length;
              } else {
                window.Debug.log('  Invalid length, stopping');
                break;
              }
            } else if (tag === 0xFFFE && group === 0xE0DD) {
              // Sequence delimiter - end of fragments
              window.Debug.log('  Sequence delimiter found');
              break;
            } else {
              window.Debug.log('  Unknown tag, stopping parse');
              break;
            }
          }

          if (fragments.length === 0) {
            window.Debug.warn('No valid JPEG fragments found in encapsulated data');
            // Don't fallback - this data is definitely encapsulated but invalid
          } else {
            window.Debug.log(`Found ${fragments.length} JPEG fragment(s)`);
          }

          if (fragments.length > 0) {
            // Use the first fragment (single-frame images have one fragment)
            const jpegData = fragments[0];
            window.Debug.log('Decoding JPEG data:', jpegData.length, 'bytes');
            window.Debug.log('First bytes:', Array.from(jpegData.slice(0, 10)).map(b => '0x' + b.toString(16).padStart(2, '0')).join(' '));

            // Check if decoder is available
            if (typeof window.Decoder !== 'undefined') {
              const decoder = new window.Decoder();
              const decompressed = decoder.decode(jpegData.buffer, jpegData.byteOffset, jpegData.byteLength);

              if (decompressed && decompressed.buffer) {
                window.Debug.log('Successfully decompressed:', decompressed.length, 'values');

                // Check if this is RGB data (samples per pixel = 3)
                const samplesPerPixel = DicomUtils.getUint16(dataSet, 'x00280002') || 1;
                const bitsAllocated = DicomUtils.getUint16(dataSet, 'x00280100') || 16;

                window.Debug.log('Samples per pixel:', samplesPerPixel, 'Bits allocated:', bitsAllocated);

                // Convert to appropriate array type
                if (bitsAllocated === 16) {
                  pixelData = new Uint16Array(decompressed.buffer);
                } else {
                  pixelData = new Uint8Array(decompressed.buffer);
                }

                window.Debug.log('Decompressed pixel data:', pixelData.length, 'values');

                // For RGB images, adjust dimensions (actual pixels = values / 3)
                if (samplesPerPixel === 3) {
                  window.Debug.log('RGB image detected, values will be divided by 3 for pixel count');
                }

                return pixelData;
              }
            } else {
              window.Debug.error('JPEG Lossless Decoder not loaded - check if library loaded correctly');
              window.Debug.log('Available on window:', Object.keys(window).filter(k => k.includes('Decoder') || k.includes('jpeg') || k.includes('lossless')));
            }
          }
        } catch (e) {
          window.Debug.error('Decompression failed:', e);
          window.Debug.error('Error stack:', e.stack);
        }
      }

      // Try uncompressed Uint16Array (16-bit pixel data)
      try {
        const uint16Length = dataLength / 2;
        window.Debug.log('Attempting Uint16Array with length:', uint16Length);
        pixelData = new Uint16Array(buffer, dataOffset, uint16Length);

        window.Debug.log('Uint16Array created, length:', pixelData.length);
        if (pixelData && pixelData.length > 0) {
          window.Debug.log('Extracted Uint16 pixel data:', pixelData.length, 'pixels');
          return pixelData;
        }
      } catch (e) {
        window.Debug.warn('Uint16 extraction error:', e.message);
      }

      // Try Uint8Array (8-bit pixel data)
      try {
        window.Debug.log('Attempting Uint8Array with length:', dataLength);
        pixelData = new Uint8Array(buffer, dataOffset, dataLength);

        window.Debug.log('Uint8Array created, length:', pixelData.length);
        if (pixelData && pixelData.length > 0) {
          window.Debug.log('Extracted Uint8 pixel data:', pixelData.length, 'pixels');
          return pixelData;
        }
      } catch (e) {
        window.Debug.warn('Uint8 extraction error:', e.message);
      }

      window.Debug.warn('Could not extract pixel data');
      return null;
    } catch (error) {
      window.Debug.warn('Error extracting pixel data:', error);
      return null;
    }
  }

  /**
   * Render pixel data to canvas with windowing
   */
  renderPixelData(ctx, pixelData, dims, windowSettings, dicomWindowSettings = {}) {
    // Check if this is RGB data (3 values per pixel)
    const expectedPixels = dims.rows * dims.columns;
    const actualValues = pixelData.length;
    const isRGB = actualValues === expectedPixels * 3;
    const actualPixels = isRGB ? actualValues / 3 : actualValues;

    window.Debug.log('Rendering:', {
      expectedPixels,
      actualValues,
      actualPixels,
      dims,
      isRGB,
      mismatch: expectedPixels !== actualPixels
    });

    // If we don't have enough pixels, recalculate dimensions from actual data
    if (actualPixels !== expectedPixels) {
      const side = Math.floor(Math.sqrt(actualPixels));
      if (side * side === actualPixels || Math.abs(side * side - actualPixels) < side) {
        window.Debug.log(`Recalculating dimensions from pixel count: ${side}×${side}`);
        dims.rows = side;
        dims.columns = side;
      }
    }

    // Calculate min/max from actual data for auto-windowing
    let minVal = Infinity;
    let maxVal = -Infinity;
    for (let i = 0; i < pixelData.length; i++) {
      if (pixelData[i] < minVal) minVal = pixelData[i];
      if (pixelData[i] > maxVal) maxVal = pixelData[i];
    }

    window.Debug.log('Pixel value range:', { minVal, maxVal });

    const imageData = ctx.createImageData(dims.columns, dims.rows);
    const data = imageData.data;

    // Calculate data range for auto-windowing
    const dataRange = maxVal - minVal;

    // Get current UI window settings
    const currentWindow = this.loader.getWindow();

    // Determine which window settings to use:
    // 1. If user hasn't adjusted sliders (still at defaults), use DICOM settings if available
    // 2. Otherwise use user's slider settings
    // 3. Fall back to auto-windowing
    const isDefaultSettings = (currentWindow.center === 0 || currentWindow.center === undefined) &&
      (currentWindow.width === 400 || currentWindow.width === undefined);

    let wl, ww;
    if (isDefaultSettings) {
      // User hasn't changed sliders - use DICOM settings or auto-window
      if (dicomWindowSettings.windowCenter !== null && dicomWindowSettings.windowWidth !== null) {
        wl = dicomWindowSettings.windowCenter;
        ww = dicomWindowSettings.windowWidth;
        window.Debug.log('Using DICOM window settings');
      } else {
        // Auto-window based on actual data range
        wl = (maxVal + minVal) / 2;
        ww = dataRange * 1.2; // 20% wider window for better contrast
        window.Debug.log('Using auto-windowing based on data range');
      }
    } else {
      // Use user's slider settings
      wl = currentWindow.center;
      ww = currentWindow.width;
      window.Debug.log('Using user slider settings');
    }

    const min = wl - ww / 2;
    const max = wl + ww / 2;
    const range = max - min || 1; // Prevent division by zero

    window.Debug.log('Window settings:', { wl, ww, min, max, autoWindowing: isDefaultSettings });

    // Map pixel values to display (preserve RGB color overlays when present)
    const totalPixels = dims.rows * dims.columns;
    for (let i = 0; i < totalPixels; i++) {
      const baseIndex = i * 4;

      if (isRGB) {
        // Preserve RGB color for overlays/annotations
        const r = pixelData[i * 3];
        const g = pixelData[i * 3 + 1];
        const b = pixelData[i * 3 + 2];

        // Apply windowing to RGB values individually for better contrast
        const applyWindow = (val) => {
          if (val < min) return 0;
          if (val > max) return 255;
          return Math.floor(((val - min) / range) * 255);
        };

        data[baseIndex] = applyWindow(r);     // R
        data[baseIndex + 1] = applyWindow(g); // G
        data[baseIndex + 2] = applyWindow(b); // B
        data[baseIndex + 3] = 255;            // A
      } else {
        // Grayscale image
        const value = pixelData[i];

        // Apply windowing
        let normalized;
        if (value < min) {
          normalized = 0;
        } else if (value > max) {
          normalized = 255;
        } else {
          normalized = Math.floor(((value - min) / range) * 255);
        }

        // Set RGBA (same value for R, G, B for grayscale)
        data[baseIndex] = normalized;     // R
        data[baseIndex + 1] = normalized; // G
        data[baseIndex + 2] = normalized; // B
        data[baseIndex + 3] = 255;        // A
      }
    }

    ctx.putImageData(imageData, 0, 0);

    // Render overlay if enabled
    if (this.showOverlay) {
      const patientInfo = this.loader.getPatientInfo();
      if (patientInfo) {
        this.renderOverlay(this.canvas, patientInfo);
      }
    }
  }

  /**
   * Render DICOM overlay text on canvas corners
   */
  renderOverlay(canvas, patientInfo) {
    if (!patientInfo) return;

    const ctx = canvas.getContext('2d');
    const padding = 10;
    const lineHeight = 16;
    const fontSize = 13;

    // Set text styling
    ctx.font = `${fontSize}px monospace`;
    ctx.textBaseline = 'top';

    // Helper to draw text with shadow for readability
    const drawText = (text, x, y) => {
      // Black shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
      ctx.fillText(text, x + 1, y + 1);
      // White text
      ctx.fillStyle = 'white';
      ctx.fillText(text, x, y);
    };

    // LEFT TOP - Patient demographics
    const leftTop = [];
    if (patientInfo.patientName) leftTop.push(`${patientInfo.patientName}`);
    if (patientInfo.patientID) leftTop.push(`ID: ${patientInfo.patientID}`);
    if (patientInfo.patientBirthDate) leftTop.push(`DOB: ${patientInfo.patientBirthDate}`);
    if (patientInfo.patientSex) leftTop.push(`Sex: ${patientInfo.patientSex}`);
    if (patientInfo.patientAge) leftTop.push(`Age: ${patientInfo.patientAge}`);

    leftTop.forEach((text, i) => {
      drawText(text, padding, padding + i * lineHeight);
    });

    // LEFT BOTTOM - Series information
    const leftBottom = [];
    if (patientInfo.modality) leftBottom.push(`Modality: ${patientInfo.modality}`);
    if (patientInfo.bodyPartExamined) leftBottom.push(`Body Part: ${patientInfo.bodyPartExamined}`);
    if (patientInfo.seriesDescription) leftBottom.push(`${patientInfo.seriesDescription}`);
    if (patientInfo.seriesDate) leftBottom.push(`Series: ${patientInfo.seriesDate}`);
    if (patientInfo.sliceLocation !== null && patientInfo.sliceLocation !== undefined) {
      const sliceLoc = parseFloat(patientInfo.sliceLocation);
      if (!isNaN(sliceLoc)) {
        leftBottom.push(`Slice: ${sliceLoc.toFixed(1)} mm`);
      }
    }
    if (patientInfo.sliceThickness) leftBottom.push(`Thickness: ${patientInfo.sliceThickness} mm`);

    leftBottom.forEach((text, i) => {
      const y = canvas.height - padding - (leftBottom.length - i) * lineHeight;
      drawText(text, padding, y);
    });

    // RIGHT TOP - Study information
    const rightTop = [];
    if (patientInfo.studyDescription) rightTop.push(`${patientInfo.studyDescription}`);
    if (patientInfo.studyDate) rightTop.push(`Study: ${patientInfo.studyDate}`);
    if (patientInfo.studyTime) rightTop.push(`Time: ${patientInfo.studyTime}`);
    if (patientInfo.institution) rightTop.push(`${patientInfo.institution}`);
    if (patientInfo.stationName) rightTop.push(`${patientInfo.stationName}`);

    rightTop.forEach((text, i) => {
      const textWidth = ctx.measureText(text).width;
      const x = canvas.width - padding - textWidth;
      drawText(text, x, padding + i * lineHeight);
    });

    // RIGHT BOTTOM - Image technical data
    const rightBottom = [];

    // Get actual dimensions from the canvas
    if (canvas.width && canvas.height) {
      rightBottom.push(`${canvas.width} × ${canvas.height}`);
    }

    // Get bits and instance from current image metadata
    const currentImage = this.loader.getCurrentImage();
    if (currentImage) {
      // Get bitsAllocated directly from dataSet as number (not from metadata string)
      const bits = currentImage.dataSet ? DicomUtils.getUint16(currentImage.dataSet, 'x00280100') : null;
      window.Debug.log('DEBUG canvas overlay bits:', bits, 'type:', typeof bits);
      if (bits && bits > 0) {
        rightBottom.push(`${bits} bit`);
      }
      if (currentImage.metadata && currentImage.metadata.imageType) {
        // Simplify imageType - just show first part
        const imageTypeParts = currentImage.metadata.imageType.split('\\');
        rightBottom.push(imageTypeParts[0] || currentImage.metadata.imageType);
      }
      if (currentImage.metadata.instanceNumber) {
        rightBottom.push(`#${currentImage.metadata.instanceNumber}`);
      }
    }

    rightBottom.forEach((text, i) => {
      const textWidth = ctx.measureText(text).width;
      const x = canvas.width - padding - textWidth;
      const y = canvas.height - padding - (rightBottom.length - i) * lineHeight;
      drawText(text, x, y);
    });
  }

  /**
   * Render DICOM overlay as HTML (for fullscreen - won't scale with zoom)
   */
  renderHtmlOverlay(patientInfo) {
    if (!patientInfo) return;

    // LEFT TOP - Patient demographics
    const leftTop = [];
    if (patientInfo.patientName) leftTop.push(`${patientInfo.patientName}`);
    if (patientInfo.patientID) leftTop.push(`ID: ${patientInfo.patientID}`);
    if (patientInfo.patientBirthDate) leftTop.push(`DOB: ${patientInfo.patientBirthDate}`);
    if (patientInfo.patientSex) leftTop.push(`Sex: ${patientInfo.patientSex}`);
    if (patientInfo.patientAge) leftTop.push(`Age: ${patientInfo.patientAge}`);

    // LEFT BOTTOM - Series information
    const leftBottom = [];
    if (patientInfo.modality) leftBottom.push(`Modality: ${patientInfo.modality}`);
    if (patientInfo.bodyPartExamined) leftBottom.push(`Body Part: ${patientInfo.bodyPartExamined}`);
    if (patientInfo.seriesDescription) leftBottom.push(`${patientInfo.seriesDescription}`);
    if (patientInfo.seriesDate) leftBottom.push(`Series: ${patientInfo.seriesDate}`);
    if (patientInfo.sliceLocation !== null && patientInfo.sliceLocation !== undefined) {
      const sliceLoc = parseFloat(patientInfo.sliceLocation);
      if (!isNaN(sliceLoc)) {
        leftBottom.push(`Slice: ${sliceLoc.toFixed(1)} mm`);
      }
    }
    if (patientInfo.sliceThickness) leftBottom.push(`Thickness: ${patientInfo.sliceThickness} mm`);

    // RIGHT TOP - Study information
    const rightTop = [];
    if (patientInfo.studyDescription) rightTop.push(`${patientInfo.studyDescription}`);
    if (patientInfo.studyDate) rightTop.push(`Study: ${patientInfo.studyDate}`);
    if (patientInfo.studyTime) rightTop.push(`Time: ${patientInfo.studyTime}`);
    if (patientInfo.institution) rightTop.push(`${patientInfo.institution}`);
    if (patientInfo.stationName) rightTop.push(`${patientInfo.stationName}`);

    // RIGHT BOTTOM - Image technical data
    const rightBottom = [];

    // Get actual dimensions from the canvas
    const canvas = this.fullscreenCanvas;
    if (canvas.width && canvas.height) {
      rightBottom.push(`${canvas.width} × ${canvas.height}`);
    }

    // Get bits and instance from current image metadata
    const currentImage = this.loader.getCurrentImage();
    if (currentImage) {
      // Get bitsAllocated directly from dataSet as number (not from metadata string)
      const bits = currentImage.dataSet ? DicomUtils.getUint16(currentImage.dataSet, 'x00280100') : null;
      window.Debug.log('DEBUG fullscreen overlay bits:', bits, 'type:', typeof bits);
      if (bits && bits > 0) {
        rightBottom.push(`${bits} bit`);
      }
      if (currentImage.metadata && currentImage.metadata.imageType) {
        // Simplify imageType - just show first part
        const imageTypeParts = currentImage.metadata.imageType.split('\\');
        rightBottom.push(imageTypeParts[0] || currentImage.metadata.imageType);
      }
      if (currentImage.metadata.instanceNumber) {
        rightBottom.push(`#${currentImage.metadata.instanceNumber}`);
      }
    }

    // Build HTML
    const html = `
      <div class="overlay-corner overlay-top-left">${leftTop.join('<br>')}</div>
      <div class="overlay-corner overlay-bottom-left">${leftBottom.join('<br>')}</div>
      <div class="overlay-corner overlay-top-right">${rightTop.join('<br>')}</div>
      <div class="overlay-corner overlay-bottom-right">${rightBottom.join('<br>')}</div>
    `;

    this.fullscreenOverlayLayer.innerHTML = html;
  }

  /**
   * Update patient information display
   */
  updatePatientInfo() {
    const patientInfo = this.loader.getPatientInfo();

    if (!patientInfo) {
      document.getElementById('headerPatientInfo').innerHTML = '<span class="placeholder">No patient data loaded</span>';
      this.patientDetails.innerHTML = '<p class="placeholder">No series information available</p>';
      return;
    }

    // Update header with static patient info
    const patientName = patientInfo.patientName || 'Unknown';
    const patientID = patientInfo.patientID || 'N/A';
    const patientSex = patientInfo.patientSex || '';
    const patientAge = patientInfo.patientAge || '';
    const studyDate = patientInfo.studyDate || '';

    const demographicInfo = [];
    if (patientSex) demographicInfo.push(patientSex);
    if (patientAge) demographicInfo.push(patientAge);
    if (studyDate) demographicInfo.push(studyDate);

    const headerHtml = `
      <strong>${patientName}</strong> 
      <span class="separator">|</span> 
      ID: ${patientID}
      ${demographicInfo.length > 0 ? '<span class="separator">|</span>' : ''}
      ${demographicInfo.join(' • ')}
    `;
    document.getElementById('headerPatientInfo').innerHTML = headerHtml;

    // Update card with series-specific info only
    const seriesFields = [
      { key: 'seriesDescription', label: 'Series Description' },
      { key: 'modality', label: 'Modality' },
      { key: 'sliceThickness', label: 'Slice Thickness' },
      { key: 'seriesNumber', label: 'Series Number' }
    ];

    let html = '';
    for (const field of seriesFields) {
      const value = patientInfo[field.key];
      if (value) {
        html += `
          <div class="patient-detail-item">
            <span class="patient-detail-label">${field.label}</span>
            <span class="patient-detail-value">${value}</span>
          </div>
        `;
      }
    }

    if (!html) {
      this.patientDetails.innerHTML = '<p class="placeholder">Series data not available</p>';
    } else {
      this.patientDetails.innerHTML = html;
    }
  }

  /**
   * Update image counter
   */
  updateImageCounter() {
    const current = this.loader.getCurrentIndex() + 1;
    const total = this.loader.getTotalImages();
    this.imageCounter.textContent = `Image ${current} of ${total}`;
  }

  /**
   * Update slider position and range
   */
  updateSlider() {
    const total = this.loader.getTotalImages();
    const current = this.loader.getCurrentIndex();

    this.imageSlider.max = Math.max(0, total - 1);
    this.imageSlider.value = current;
  }

  /**
   * Update button disabled states
   */
  updateButtonStates() {
    const current = this.loader.getCurrentIndex();
    const total = this.loader.getTotalImages();

    this.prevBtn.disabled = current === 0;
    this.nextBtn.disabled = current === total - 1;
  }

  /**
   * Show/hide loading spinner
   */
  showSpinner(show) {
    this.loadingSpinner.style.display = show ? 'flex' : 'none';
  }

  /**
   * Show error message
   */
  showError(message) {
    const alert = document.createElement('div');
    alert.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background-color: #f85149;
            color: white;
            padding: 16px;
            border-radius: 8px;
            z-index: 1000;
            max-width: 400px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            animation: slideIn 0.3s ease-out;
        `;

    alert.innerHTML = `
            <div style="margin-bottom: 8px; font-weight: 600;">Error</div>
            <div>${message}</div>
        `;

    document.body.appendChild(alert);

    setTimeout(() => {
      alert.style.animation = 'slideOut 0.3s ease-out';
      setTimeout(() => alert.remove(), 300);
    }, 5000);
  }

  /**
   * Show success message
   */
  showSuccess(message) {
    const alert = document.createElement('div');
    alert.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            background-color: #3fb950;
            color: white;
            padding: 16px;
            border-radius: 8px;
            z-index: 1000;
            max-width: 400px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        `;

    alert.textContent = message;
    document.body.appendChild(alert);

    setTimeout(() => alert.remove(), 3000);
  }

  /**
   * Enter fullscreen mode
   */
  enterFullscreen() {
    if (!this.loader.getCurrentImage()) {
      return;
    }

    this.isFullscreen = true;
    this.fullscreenZoom = 1;
    this.fullscreenPan = { x: 0, y: 0 };
    this.fullscreenOverlay.style.display = 'flex';

    this.updateFullscreenDisplay();
  }

  /**
   * Exit fullscreen mode
   */
  exitFullscreen() {
    this.isFullscreen = false;
    this.fullscreenOverlay.style.display = 'none';

    // Reset transform
    this.fullscreenCanvas.style.transform = '';

    // Update main display
    this.updateDisplay();
  }

  /**
   * Update fullscreen display
   */
  async updateFullscreenDisplay() {
    const imageData = this.loader.getCurrentImage();
    if (!imageData) return;

    // Get current series info
    const currentSeries = this.loader.currentSeries;
    const currentIndex = this.loader.currentIndex;
    const totalImages = this.loader.currentImages.length;

    // Update counter
    this.fullscreenCounter.textContent = `Image ${currentIndex + 1} of ${totalImages}`;

    // Update series info
    this.fullscreenSeriesInfo.textContent = currentSeries?.description || `Series ${currentSeries?.name || ''}`;

    // Render image
    await this.renderDicomImage(this.fullscreenCanvas, imageData);

    // Render overlay if enabled (using separate HTML layer that won't scale)
    if (this.showOverlay) {
      const patientInfo = this.loader.getPatientInfo();
      if (patientInfo) {
        this.renderHtmlOverlay(patientInfo);
        this.fullscreenOverlayLayer.style.display = 'block';
      }
    } else {
      this.fullscreenOverlayLayer.style.display = 'none';
    }

    // Apply zoom and pan
    this.applyFullscreenTransform();
  }

  /**
   * Setup fullscreen zoom and pan controls
   */
  setupFullscreenControls() {
    let isPanning = false;
    let lastPos = { x: 0, y: 0 };
    let pinchStartDistance = 0;
    let initialZoom = 1;

    // Mouse wheel zoom
    this.fullscreenCanvas.addEventListener('wheel', (e) => {
      if (!this.isFullscreen) return;
      e.preventDefault();

      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      this.fullscreenZoom = Math.max(1, Math.min(10, this.fullscreenZoom * delta));

      if (this.fullscreenZoom === 1) {
        this.fullscreenPan = { x: 0, y: 0 };
      }

      this.applyFullscreenTransform();
    });

    // Mouse pan
    this.fullscreenCanvas.addEventListener('mousedown', (e) => {
      if (!this.isFullscreen || this.fullscreenZoom === 1) return;
      isPanning = true;
      lastPos = { x: e.clientX, y: e.clientY };
      this.fullscreenCanvas.classList.add('zoomed');
    });

    document.addEventListener('mousemove', (e) => {
      if (!isPanning) return;

      const dx = e.clientX - lastPos.x;
      const dy = e.clientY - lastPos.y;

      this.fullscreenPan.x += dx;
      this.fullscreenPan.y += dy;

      lastPos = { x: e.clientX, y: e.clientY };
      this.applyFullscreenTransform();
    });

    document.addEventListener('mouseup', () => {
      isPanning = false;
      this.fullscreenCanvas.classList.remove('zoomed');
    });

    // Touch pinch zoom and pan
    let touches = [];

    this.fullscreenCanvas.addEventListener('touchstart', (e) => {
      if (!this.isFullscreen) return;

      touches = Array.from(e.touches);

      if (touches.length === 2) {
        // Pinch zoom start
        e.preventDefault();
        const dx = touches[0].clientX - touches[1].clientX;
        const dy = touches[0].clientY - touches[1].clientY;
        pinchStartDistance = Math.sqrt(dx * dx + dy * dy);
        initialZoom = this.fullscreenZoom;
      } else if (touches.length === 1 && this.fullscreenZoom > 1) {
        // Pan start
        e.preventDefault();
        lastPos = { x: touches[0].clientX, y: touches[0].clientY };
      }
    });

    this.fullscreenCanvas.addEventListener('touchmove', (e) => {
      if (!this.isFullscreen) return;

      touches = Array.from(e.touches);

      if (touches.length === 2) {
        // Pinch zoom
        e.preventDefault();
        const dx = touches[0].clientX - touches[1].clientX;
        const dy = touches[0].clientY - touches[1].clientY;
        const distance = Math.sqrt(dx * dx + dy * dy);

        const scale = distance / pinchStartDistance;
        this.fullscreenZoom = Math.max(1, Math.min(10, initialZoom * scale));

        if (this.fullscreenZoom === 1) {
          this.fullscreenPan = { x: 0, y: 0 };
        }

        this.applyFullscreenTransform();
      } else if (touches.length === 1 && this.fullscreenZoom > 1) {
        // Pan
        e.preventDefault();
        const dx = touches[0].clientX - lastPos.x;
        const dy = touches[0].clientY - lastPos.y;

        this.fullscreenPan.x += dx;
        this.fullscreenPan.y += dy;

        lastPos = { x: touches[0].clientX, y: touches[0].clientY };
        this.applyFullscreenTransform();
      }
    });

    this.fullscreenCanvas.addEventListener('touchend', () => {
      if (!this.isFullscreen) return;
      touches = [];
    });

    // Swipe navigation (only when not zoomed)
    let swipeStart = null;

    this.fullscreenOverlay.addEventListener('touchstart', (e) => {
      if (!this.isFullscreen || this.fullscreenZoom > 1) return;
      if (e.target === this.fullscreenCanvas) return;

      swipeStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    });

    this.fullscreenOverlay.addEventListener('touchend', (e) => {
      if (!this.isFullscreen || !swipeStart || this.fullscreenZoom > 1) return;
      if (e.target === this.fullscreenCanvas) return;

      const swipeEnd = { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
      const dx = swipeStart.x - swipeEnd.x;
      const dy = swipeStart.y - swipeEnd.y;

      const threshold = 50;

      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > threshold) {
        if (dx > 0) {
          // Swipe left - next image
          if (this.loader.nextImage()) {
            this.updateFullscreenDisplay();
          }
        } else {
          // Swipe right - previous image
          if (this.loader.previousImage()) {
            this.updateFullscreenDisplay();
          }
        }
      }

      swipeStart = null;
    });
  }

  /**
   * Apply zoom and pan transform to fullscreen canvas
   */
  applyFullscreenTransform() {
    if (!this.isFullscreen) return;

    // Apply CSS transform for zoom and pan
    const transform = `translate(${this.fullscreenPan.x}px, ${this.fullscreenPan.y}px) scale(${this.fullscreenZoom})`;
    this.fullscreenCanvas.style.transform = transform;

    // Update cursor
    if (this.fullscreenZoom > 1) {
      this.fullscreenCanvas.classList.add('zoomed');
    } else {
      this.fullscreenCanvas.classList.remove('zoomed');
    }
  }

  /**
   * Open info modal
   */
  openInfoModal() {
    this.infoModal.style.display = 'flex';
  }

  /**
   * Close info modal
   */
  closeInfoModal() {
    this.infoModal.style.display = 'none';
  }
}

// Export for use
if (typeof module !== 'undefined' && module.exports) {
  module.exports = UIManager;
}


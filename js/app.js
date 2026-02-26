/**
 * MRT DICOM Viewer - Main Application
 * Orchestrates loading series and managing the viewer
 */

class MRTViewer {
  constructor() {
    this.loader = new DicomLoader();
    this.ui = new UIManager(this.loader);
    this.seriesBase = 'SERIES/';
  }

  /**
   * Initialize the application
   */
  async init() {
    try {
      window.Debug.info('Initializing MRT DICOM Viewer...');

      // Initialize Cornerstone
      const canvas = document.getElementById('dicomCanvas');
      await this.loader.initializeCornerstone(canvas);

      // Attempt to auto-discover series
      await this.discoverAndLoadSeries();

      window.Debug.info('MRT DICOM Viewer initialized successfully');
    } catch (error) {
      window.Debug.error('Error initializing viewer:', error);
      this.ui.showError('Failed to initialize viewer: ' + error.message);
    }
  }

  /**
   * Discover and load series from SERIES directory
   */
  async discoverAndLoadSeries() {
    try {
      this.ui.showSpinner(true);

      // Try to auto-discover series folders
      // For static deployment, we'll try common series numbers
      const seriesToTry = [];

      // First, try to fetch a directory listing
      try {
        const response = await fetch(this.seriesBase);
        if (response.ok) {
          const html = await response.text();
          // Parse for folder links - matches href="./000001/" or href="000001/" formats
          const regex = /href="[^"]*(\d{6})\/"/g;
          let match;
          while ((match = regex.exec(html)) !== null) {
            seriesToTry.push(match[1]);
          }
        }
      } catch (e) {
        window.Debug.log('Directory listing not available, using common series numbers');
      }

      // If no directories found from listing, try common series numbers
      if (seriesToTry.length === 0) {
        window.Debug.log('Trying default series numbers 000001-000008...');
        for (let i = 1; i <= 8; i++) {
          seriesToTry.push(String(i).padStart(6, '0'));
        }
      }

      if (seriesToTry.length === 0) {
        this.ui.showError(
          'No series found. Please ensure SERIES folder exists.\n' +
          'Expected structure: SERIES/000001/, SERIES/000002/, etc.'
        );
        this.ui.showSpinner(false);
        return;
      }

      window.Debug.log(`Found ${seriesToTry.length} potential series`);

      // Load each series
      let loadedCount = 0;
      for (const seriesNum of seriesToTry) {
        try {
          const seriesPath = `${this.seriesBase}${seriesNum}/`;
          const files = await this.getSeriesFiles(seriesPath);

          if (files.length > 0) {
            await this.loader.loadSeries(seriesNum, files, this.seriesBase);
            loadedCount++;
          }
        } catch (error) {
          window.Debug.warn(`Failed to load series ${seriesNum}:`, error);
          // Continue trying other series
        }
      }

      if (loadedCount === 0) {
        this.ui.showError('No valid DICOM series could be loaded');
        this.ui.showSpinner(false);
        return;
      }

      // Render series grid
      const series = this.loader.getAllSeries();
      await this.ui.renderSeriesThumbnails(series);

      // Select first series
      if (series.length > 0) {
        await this.ui.selectSeries(series[0].name);
      }

      this.ui.showSpinner(false);
      window.Debug.info(`Successfully loaded ${loadedCount} series`);
    } catch (error) {
      window.Debug.error('Error discovering series:', error);
      this.ui.showError('Error loading series: ' + error.message);
      this.ui.showSpinner(false);
    }
  }

  /**
   * Get list of files in a series directory
   */
  async getSeriesFiles(seriesPath) {
    try {
      const response = await fetch(seriesPath);
      if (!response.ok) {
        throw new Error(`Cannot access ${seriesPath}`);
      }

      const html = await response.text();
      const files = [];

      // Parse HTML to extract file names
      // Common patterns: href="filename" or data-file="filename"
      const regex = /href="([^"\/]+)"|data-file="([^"]+)"/g;
      let match;

      while ((match = regex.exec(html)) !== null) {
        const file = match[1] || match[2];
        // Filter out parent directory and non-numeric names
        if (file && file !== '../' && /^\d+$/.test(file)) {
          files.push(file);
        }
      }

      // If no files found, try a different approach
      if (files.length === 0) {
        // Try numeric pattern matching (one or more digits)
        const lines = html.split('\n');
        for (const line of lines) {
          const numMatch = line.match(/>\s*(\d+)\s*</);
          if (numMatch && numMatch[1] !== '..') {
            files.push(numMatch[1]);
          }
        }
      }

      // Sort numerically
      files.sort((a, b) => parseInt(a) - parseInt(b));

      return files;
    } catch (error) {
      window.Debug.warn(`Error getting files from ${seriesPath}:`, error);
      return [];
    }
  }

  /**
   * Manually load a specific series
   */
  async loadSpecificSeries(seriesName, imageFiles) {
    try {
      this.ui.showSpinner(true);
      await this.loader.loadSeries(seriesName, imageFiles, this.seriesBase);
      const series = this.loader.getAllSeries();
      this.ui.renderSeriesThumbnails(series);
      this.ui.selectSeries(seriesName);
      this.ui.showSpinner(false);
    } catch (error) {
      this.ui.showError('Error loading series: ' + error.message);
      this.ui.showSpinner(false);
    }
  }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', async () => {
  // Fix mobile viewport height to account for browser UI
  const setViewportHeight = () => {
    const vh = window.innerHeight;
    document.documentElement.style.setProperty('--vh', `${vh}px`);
  };

  setViewportHeight();
  window.addEventListener('resize', setViewportHeight);
  window.addEventListener('orientationchange', setViewportHeight);

  const viewer = new MRTViewer();
  await viewer.init();

  // Expose to global scope for debugging
  window.viewer = viewer;

  // Handle any unhandled errors (set up after Debug is ready)
  window.addEventListener('error', (event) => {
    window.Debug.error('Unhandled error:', event.error);
  });

  window.addEventListener('unhandledrejection', (event) => {
    window.Debug.error('Unhandled rejection:', event.reason);
  });
});

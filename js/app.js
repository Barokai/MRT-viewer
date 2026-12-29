/**
 * MRT DICOM Viewer - Main Application
 * Lets the user open local DICOM files and ZIP archives and hands them to the viewer.
 *
 * Privacy: files are only read into memory of this tab. Nothing is uploaded
 * (enforced by the Content-Security-Policy in index.html) or persisted.
 */

class MRTViewer {
  constructor() {
    this.loader = new DicomLoader();
    this.ui = new UIManager(this.loader);
    this.isLoading = false;
  }

  async init() {
    Dialogs.init();
    this.setupFileInputs();
    this.setupDragAndDrop();
    window.Debug.log('MRT DICOM Viewer initialized');
  }

  setupFileInputs() {
    for (const [buttonId, inputId] of [['openFolderBtn', 'folderInput'], ['openFilesBtn', 'fileInput']]) {
      const input = document.getElementById(inputId);
      document.getElementById(buttonId).addEventListener('click', () => input.click());
      input.addEventListener('change', async () => {
        const files = Array.from(input.files);
        await this.openFiles(files);
        // Drop the file references and allow opening the same selection again
        input.value = '';
      });
    }

    document.getElementById('closeStudyBtn').addEventListener('click', () => {
      if (this.isLoading) return;
      this.loader.clear();
      this.ui.showStudy([]);
    });
  }

  setupDragAndDrop() {
    // Always prevent the default, otherwise the browser navigates to the dropped file
    window.addEventListener('dragover', (e) => {
      e.preventDefault();
      document.body.classList.add('dragging');
    });
    window.addEventListener('dragleave', (e) => {
      if (!e.relatedTarget) document.body.classList.remove('dragging');
    });
    window.addEventListener('drop', async (e) => {
      e.preventDefault();
      document.body.classList.remove('dragging');
      // Entries must be collected synchronously, the item list is emptied afterwards
      const entries = Array.from(e.dataTransfer.items)
        .map(item => item.webkitGetAsEntry() || item.getAsFile())
        .filter(Boolean);
      try {
        const files = (await Promise.all(entries.map(entry => this.readEntry(entry)))).flat();
        await this.openFiles(files);
      } catch (error) {
        window.Debug.error('Error reading dropped files:', error);
        this.ui.showError('Could not read the dropped files');
      }
    });
  }

  /**
   * Recursively collect the files of a dropped file or folder
   */
  async readEntry(entry) {
    if (entry instanceof File) return [entry];
    if (entry.isFile) {
      return [await new Promise((resolve, reject) => entry.file(resolve, reject))];
    }

    const reader = entry.createReader();
    const files = [];
    // readEntries returns the folder content in batches until it is empty
    for (; ;) {
      const batch = await new Promise((resolve, reject) => reader.readEntries(resolve, reject));
      if (batch.length === 0) return files;
      for (const child of batch) {
        files.push(...await this.readEntry(child));
      }
    }
  }

  /**
   * Replace the current study with the images found in the given files
   */
  async openFiles(files) {
    if (this.isLoading || files.length === 0) return;

    this.isLoading = true;
    this.ui.showSpinner(true);
    try {
      const { series, failed, encrypted } = await this.loader.loadFiles(files, (done, total) => {
        this.ui.showProgress(`Reading file ${done} of ${total}…`);
      });

      if (series.length > 0) this.ui.showStudy(series);

      // One message, because a second one would cover the first
      const problems = [];
      if (encrypted) problems.push('Password-protected ZIP files cannot be opened. Unpack them first.');
      else if (series.length === 0) problems.push('No displayable DICOM images found in the selection.');
      if (failed > 0) problems.push(`${failed} file(s) could not be read and are not shown.`);
      if (problems.length > 0) this.ui.showError(problems.join(' '));
    } catch (error) {
      window.Debug.error('Error opening files:', error);
      this.ui.showError('Error opening files: ' + error.message);
    } finally {
      this.isLoading = false;
      this.ui.showProgress('');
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

  window.addEventListener('error', (event) => {
    window.Debug.error('Unhandled error:', event.error);
  });

  window.addEventListener('unhandledrejection', (event) => {
    window.Debug.error('Unhandled rejection:', event.reason);
  });

  const viewer = new MRTViewer();
  await viewer.init();

  // Lets the app start offline. Saves only the app's own files, never images (see sw.js)
  navigator.serviceWorker?.register('sw.js').catch(error => {
    window.Debug.warn('Offline start is not available:', error);
  });

  // Expose to global scope for debugging
  window.viewer = viewer;
});

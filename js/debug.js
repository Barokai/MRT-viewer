/**
 * Debug Logging Utility
 * Provides controlled logging based on debug mode setting
 * 
 * Debug mode can be enabled via:
 * - Query string: ?debug=true
 * - LocalStorage: localStorage.setItem('debugMode', 'true')
 * - Console: Debug.enable() or Debug.disable()
 */

class Debug {
  constructor() {
    // Check for query string parameter on load
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('debug')) {
      this.enabled = urlParams.get('debug') !== 'false';
      localStorage.setItem('debugMode', this.enabled.toString());
    } else {
      // Check localStorage
      this.enabled = localStorage.getItem('debugMode') === 'true';
    }

    // Log initial state
    if (this.enabled) {
      console.log('%c🐛 Debug mode enabled', 'color: #00ff00; font-weight: bold');
    }
  }

  /**
   * Enable debug mode (saves to localStorage)
   */
  enable() {
    this.enabled = true;
    localStorage.setItem('debugMode', 'true');
    console.log('%c🐛 Debug mode enabled', 'color: #00ff00; font-weight: bold');
  }

  /**
   * Disable debug mode (saves to localStorage)
   */
  disable() {
    this.enabled = false;
    localStorage.setItem('debugMode', 'false');
    console.log('%c🐛 Debug mode disabled', 'color: #ff9900; font-weight: bold');
  }

  /**
   * Toggle debug mode
   */
  toggle() {
    if (this.enabled) {
      this.disable();
    } else {
      this.enable();
    }
  }

  /**
   * Check if debug mode is enabled
   */
  isEnabled() {
    return this.enabled;
  }

  /**
   * Debug-level logging (only shown when debug mode is on)
   */
  log(...args) {
    if (this.enabled) {
      console.log(...args);
    }
  }

  /**
   * Warning (always shown, but with debug context if available)
   */
  warn(...args) {
    console.warn(...args);
  }

  /**
   * Error (always shown)
   */
  error(...args) {
    console.error(...args);
  }

  /**
   * Info message (always shown for important user-facing information)
   */
  info(...args) {
    console.log(...args);
  }
}

// Create global instance
window.Debug = new Debug();

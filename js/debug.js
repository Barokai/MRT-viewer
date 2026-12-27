/**
 * Debug Logging Utility
 * Provides controlled logging based on debug mode setting
 * 
 * Debug mode can be enabled via:
 * - Query string: ?debug=true
 * - Console: Debug.enable() or Debug.disable()
 *
 * The setting is not persisted: only the app's own files are ever stored (see sw.js).
 */

class Debug {
  constructor() {
    const debug = new URLSearchParams(window.location.search).get('debug');
    this.enabled = debug !== null && debug !== 'false';

    // Log initial state
    if (this.enabled) {
      console.log('%c🐛 Debug mode enabled', 'color: #00ff00; font-weight: bold');
    }
  }

  /**
   * Enable debug mode
   */
  enable() {
    this.enabled = true;
    console.log('%c🐛 Debug mode enabled', 'color: #00ff00; font-weight: bold');
  }

  /**
   * Disable debug mode
   */
  disable() {
    this.enabled = false;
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

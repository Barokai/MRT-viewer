// Import and expose the JPEG Lossless decoder globally
import { Decoder } from './jpeg-lossless-decoder.min.js';

// Make it available on window
window.Decoder = Decoder;
window.JpegLosslessDecoder = { Decoder };

console.log('JPEG Lossless Decoder loaded and ready');

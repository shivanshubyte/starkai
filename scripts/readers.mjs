// Copies the file readers (PDF, and text inside pictures) into public/readers, so they load from this site and not from a third party.
import { cpSync, mkdirSync } from 'node:fs';
const to = 'public/readers';
mkdirSync(to, { recursive: true });
for (const [from, name] of [
  ['pdfjs-dist/legacy/build/pdf.min.mjs', 'pdf.min.mjs'],
  ['pdfjs-dist/legacy/build/pdf.worker.min.mjs', 'pdf.worker.min.mjs'],
  ['pdfjs-dist/wasm', 'wasm'],
  ['pdfjs-dist/cmaps', 'cmaps'],
  ['pdfjs-dist/standard_fonts', 'fonts'],
  ['tesseract.js/dist/worker.min.js', 'ocr-worker.js'],
  ['tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'ocr-core.wasm.js'],
  ['@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'eng.traineddata.gz'],
]) cpSync(`node_modules/${from}`, `${to}/${name}`, { recursive: true });

// Turns a dropped file into text, inside the browser. The readers are loaded only when a file needs them.
import type * as Pdf from 'pdfjs-dist';
import type { Worker as Ocr } from 'tesseract.js';
import { decodeText, officeParts, type Part } from './office';

export type Source = { name: string; parts: Part[]; skipped: string[]; hash: string; readAs: string };
export type Report = (step: string, share: number) => void;
export class Unreadable extends Error {}

const MB = 1024 * 1024;
const MAX_FILE = 50 * MB, MAX_UNZIPPED = 200 * MB, MAX_INSIDE = 200, MAX_PICTURE_PAGES = 15, MAX_PDF_PAGES = 1000;
const PICTURE = /\.(png|jpe?g|webp|bmp|gif|avif|hei[cf]|tiff?)$/i;
const starts = (b: Uint8Array, ...sig: number[]) => sig.every((v, i) => b[i] === v);
const many = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

type Tools = { ocr: () => Promise<Ocr>; report: Report };
type Read = { parts: Part[]; skipped: string[]; readAs: string };

async function readPicture(image: Blob | HTMLCanvasElement, tools: Tools): Promise<string> {
  const worker = await tools.ocr();
  let canvas = image as HTMLCanvasElement;
  if (image instanceof Blob) {
    const bitmap = await createImageBitmap(image).catch(() => { throw new Unreadable('This browser can’t open that kind of picture. Save it as a PNG or JPG and drop it again.'); });
    const long = Math.max(bitmap.width, bitmap.height);
    const scale = long > 3200 ? 3200 / long : long < 1400 ? Math.min(3, 1400 / long) : 1;
    canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const pen = canvas.getContext('2d')!;
    pen.fillStyle = '#fff';
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
  }
  return (await worker.recognize(canvas)).data.text;
}

async function readPdf(bytes: Uint8Array, tools: Tools): Promise<Read> {
  const pdf: typeof Pdf = await import(/* webpackIgnore: true */ `${location.origin}/readers/pdf.min.mjs`);
  pdf.GlobalWorkerOptions.workerSrc = '/readers/pdf.worker.min.mjs';
  const task = pdf.getDocument({ data: bytes, wasmUrl: '/readers/wasm/', cMapUrl: '/readers/cmaps/', cMapPacked: true, standardFontDataUrl: '/readers/fonts/' });
  try {
    const doc = await task.promise.catch(e => {
      throw new Unreadable(e?.name === 'PasswordException' ? 'This PDF is locked with a password. Unlock it and drop it again.' : 'This PDF is damaged and won’t open.');
    });
    const parts: Part[] = [], skipped: string[] = [];
    let pictures = 0;
    const pages = Math.min(doc.numPages, MAX_PDF_PAGES);
    for (let n = 1; n <= pages; n++) {
      tools.report(`Reading page ${n} of ${doc.numPages}`, n / pages);
      const page = await doc.getPage(n);
      const items = (await page.getTextContent()).items;
      let text = items.map(i => ('str' in i ? i.str + (i.hasEOL ? '\n' : '') : '')).join('');
      const forms = (await page.getAnnotations()).map(a => a.fieldValue).filter(v => typeof v === 'string' && v);
      if (forms.length) text += `\n${forms.join('\n')}`;
      if (text.replace(/\s/g, '').length < 20) { // a scan: a picture of a page
        if (pictures++ >= MAX_PICTURE_PAGES) { skipped.push(`page ${n}`); continue; }
        tools.report(`Page ${n} of ${doc.numPages} is a picture. Reading the words in it`, n / pages);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(3, 2400 / Math.max(base.width, base.height)) });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        await page.render({ canvas, viewport }).promise;
        text += `\n${await readPicture(canvas, tools)}`;
      }
      parts.push({ where: `Page ${n}`, text });
      page.cleanup();
    }
    if (doc.numPages > pages) skipped.push(`pages ${pages + 1} to ${doc.numPages}`);
    return { parts, skipped, readAs: many(doc.numPages, 'page') };
  } finally { await task.destroy(); }
}

async function readZip(bytes: Uint8Array, tools: Tools, depth: number): Promise<Read> {
  const { unzip, strFromU8 } = await import('fflate');
  let total = 0, tooBig = false;
  const files = await new Promise<Record<string, Uint8Array>>((done, fail) => unzip(bytes, {
    filter: f => { total += f.originalSize; if (total > MAX_UNZIPPED) tooBig = true; return !tooBig && !f.name.endsWith('/'); },
  }, (e, out) => (e ? fail(new Unreadable('This file is locked or damaged and won’t open.')) : done(out))));
  if (tooBig) throw new Unreadable('This is over 200 MB once unpacked. Drop the files inside it a few at a time.');

  const xml: Record<string, string> = {};
  for (const name in files) if (/\.(xml|rels)$|^mimetype$/.test(name)) xml[name] = strFromU8(files[name]);
  const office = officeParts(xml);
  if (office) {
    const pictures = Object.keys(files).filter(n => /^(word|ppt|xl)\/media\/|^Pictures\//.test(n) && PICTURE.test(n));
    const skipped: string[] = [];
    for (const [i, name] of pictures.entries()) {
      const short = name.split('/').pop()!;
      if (i >= MAX_PICTURE_PAGES || files[name].length < 4096) { if (i >= MAX_PICTURE_PAGES) skipped.push(short); continue; }
      tools.report(`Reading picture ${i + 1} of ${pictures.length} in the document`, (i + 1) / pictures.length);
      try { office.push({ where: `Picture ${i + 1}`, text: await readPicture(new Blob([files[name] as BlobPart]), tools) }); } catch { skipped.push(short); }
    }
    const what = xml['xl/workbook.xml'] ? many(office.filter(p => p.unit).length, 'sheet') : xml['ppt/presentation.xml'] ? many(office.filter(p => p.where.startsWith('Slide')).length, 'slide') : 'Document';
    return { parts: office, skipped, readAs: what };
  }

  if (depth > 1) throw new Unreadable('This zip has too many zips inside each other.');
  const names = Object.keys(files).filter(n => !/(^|\/)(__MACOSX\/|\.DS_Store$)/.test(n));
  const parts: Part[] = [], skipped = names.slice(MAX_INSIDE);
  for (const [i, name] of names.slice(0, MAX_INSIDE).entries()) {
    const report: Report = step => tools.report(`${name.split('/').pop()}: ${step}`, (i + 1) / names.length);
    report('opening', 0);
    try {
      const inside = await read(name, files[name], { ...tools, report }, depth + 1);
      parts.push(...inside.parts.map(p => ({ ...p, where: [name, p.where].filter(Boolean).join(', ') })));
      skipped.push(...inside.skipped.map(s => `${name}, ${s}`));
    } catch { skipped.push(name); }
  }
  if (!parts.length) throw new Unreadable('None of the files in this zip could be read.');
  return { parts, skipped, readAs: many(names.length, 'file') };
}

async function read(name: string, bytes: Uint8Array, tools: Tools, depth = 0): Promise<Read> {
  if (!bytes.length) throw new Unreadable('This file is empty.');
  if (starts(bytes, 0x25, 0x50, 0x44, 0x46)) return readPdf(bytes, tools);
  if (starts(bytes, 0x50, 0x4b, 0x03, 0x04)) return readZip(bytes, tools, depth);
  if (starts(bytes, 0xd0, 0xcf, 0x11, 0xe0)) throw new Unreadable('This is an older or password-locked Office file. Save it as .docx, .xlsx or .pptx without a password and drop it again.');
  if (starts(bytes, 0x89, 0x50, 0x4e, 0x47) || starts(bytes, 0xff, 0xd8, 0xff) || PICTURE.test(name)) {
    tools.report('Reading the words in the picture', 0.4);
    const text = await readPicture(new Blob([bytes as BlobPart]), tools);
    if (!text.trim()) throw new Unreadable('No words were found in this picture, so there was nothing to audit.');
    return { parts: [{ where: '', text }], skipped: [], readAs: 'Picture' };
  }
  const text = decodeText(bytes);
  if (text === null) throw new Unreadable('There is no text in this kind of file that we can read, so it wasn’t audited. Audio, video and apps don’t work yet.');
  if (/^{\\rtf/.test(text)) {
    const clean = text.replace(/\\'([\da-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\par[d]?\b ?|\\line\b ?/g, '\n').replace(/{\\\*[^{}]*}/g, '').replace(/\\[a-z]+-?\d* ?|[{}]/gi, '');
    return { parts: [{ where: '', text: clean }], skipped: [], readAs: 'Document' };
  }
  const encoded = /\.(eml|mht|mhtml|mbox)$/i.test(name) && /^content-transfer-encoding:\s*base64/im.test(text);
  return { parts: [{ where: '', text }], skipped: encoded ? ['encoded parts of the email, such as attachments'] : [], readAs: many(text.split('\n').length, 'line') };
}

export async function readFiles(files: File[], report: Report): Promise<Source> {
  let ocr: Promise<Ocr> | null = null;
  const tools: Tools = {
    report,
    ocr: () => (ocr ??= (async () => {
      report('Getting the picture reader ready', 0.2);
      const { createWorker } = await import('tesseract.js');
      return createWorker('eng', 1, { workerPath: '/readers/ocr-worker.js', workerBlobURL: false, corePath: '/readers/ocr-core.wasm.js', langPath: '/readers' });
    })()),
  };
  const all: Read = { parts: [], skipped: [], readAs: '' };
  const hashes: string[] = [];
  try {
    for (const file of files) {
      report(`Opening ${file.name}`, 0.05);
      try {
        if (file.size > MAX_FILE) throw new Unreadable('This file is over 50 MB. Split it and drop the parts.');
        const bytes = new Uint8Array(await file.arrayBuffer().catch(() => { throw new Unreadable('Folders can’t be read. Zip it and drop the zip.'); }));
        hashes.push([...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join(''));
        const one = await read(file.name, bytes, tools);
        const name = files.length > 1 ? file.name : '';
        all.parts.push(...one.parts.map(p => ({ ...p, where: [name, p.where].filter(Boolean).join(', ') })));
        all.skipped.push(...one.skipped.map(s => (name ? `${name}, ${s}` : s)));
        all.readAs = one.readAs;
      } catch (e) {
        if (files.length === 1) throw e instanceof Unreadable ? e : new Unreadable('Something in this file could not be read, so it wasn’t audited.');
        all.skipped.push(file.name);
      }
    }
  } finally { ocr && (ocr as Promise<Ocr>).then(w => w.terminate(), () => {}); }
  if (!all.parts.length) throw new Unreadable('None of these files could be read.');
  if (!all.parts.some(p => p.text.trim())) throw new Unreadable('We opened this file but found no text in it, so there was nothing to audit.');
  return { name: files.length > 1 ? many(files.length, 'file') : files[0].name, parts: all.parts, skipped: all.skipped, hash: hashes.join(' '), readAs: files.length > 1 ? many(files.length, 'file') : all.readAs };
}

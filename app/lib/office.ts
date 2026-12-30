// Pulls the text out of Office and OpenDocument files, which are zips of XML. Pure functions, so they are easy to test.
// Everything is kept on purpose: deleted tracked changes, comments, speaker notes and hidden sheets leak too.

export type Part = { where: string; text: string; unit?: string };

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const plain = (xml: string) => xml.replace(/<[^>]*>/g, '').replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) => {
  const code = hex ? parseInt(hex, 16) : +dec;
  return name ? ENTITIES[name] ?? all : code <= 0x10ffff ? String.fromCodePoint(code) : all;
});
const flow = (xml: string) => plain(xml.replace(/>\s*\n\s*</g, '><').replace(/<(?:w:tab|a:tab|text:tab|text:s)\b[^>]*>/g, ' ').replace(/<(?:w:br|a:br|text:line-break)\b[^>]*>|<\/(?:w:p|a:p|text:p|text:h)>/g, '\n'));
const attr = (tag: string, name: string) => plain(tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1] ?? '');
const byNumber = (a: string, b: string) => parseInt(a.match(/(\d+)\.xml/)?.[1] ?? '0') - parseInt(b.match(/(\d+)\.xml/)?.[1] ?? '0');

function sheets(files: Record<string, string>): Part[] {
  const shared = [...(files['xl/sharedStrings.xml'] ?? '').matchAll(/<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g)].map(m => plain(m[1] ?? ''));
  const targets = new Map([...(files['xl/_rels/workbook.xml.rels'] ?? '').matchAll(/<Relationship\b[^>]*>/g)].map(m => [attr(m[0], 'Id'), attr(m[0], 'Target').replace(/^\/?(?:xl\/)?/, 'xl/')]));
  const parts: Part[] = [...(files['xl/workbook.xml'] ?? '').matchAll(/<(?:\w+:)?sheet\b[^>]*>/g)].map(m => {
    const xml = files[targets.get(attr(m[0], 'r:id')) ?? ''] ?? '';
    const lines: string[] = [];
    for (const row of xml.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)) {
      const cells = [...row[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)].map(([, tag, body = '']) => {
        const type = attr(` ${tag}`, 't');
        if (type === 'inlineStr') return plain(body);
        const value = plain(body.match(/<v\b[^>]*>([\s\S]*?)<\/v>/)?.[1] ?? '');
        if (type === 's') return shared[+value] ?? '';
        return !type && /e/i.test(value) && Number.isSafeInteger(+value) ? String(+value) : value; // 4.111E15 is a card number
      });
      const at = Math.min(+attr(row[1], 'r') || lines.length + 1, 1_048_576);
      lines[Math.max(at, lines.length + 1) - 1] = cells.join('  ').replace(/\n/g, ' ');
    }
    return { where: attr(m[0], 'name') || 'Sheet', text: Array.from(lines, l => l ?? '').join('\n'), unit: 'row' };
  });
  const notes = Object.keys(files).filter(f => /^xl\/(?:comments|threadedComments\/)/.test(f)).map(f => files[f].replace(/<\/(?:comment|threadedComment)>/g, '\n')).map(plain).join('\n');
  return notes.trim() ? [...parts, { where: 'Comments', text: notes }] : parts;
}

// `files` maps each path inside the zip to its XML. Returns null when this is not a document we know.
export function officeParts(files: Record<string, string>): Part[] | null {
  const names = Object.keys(files);
  if (files['xl/workbook.xml']) return sheets(files);
  if (files['word/document.xml']) {
    const extra: [RegExp, string][] = [[/^word\/header\d*\.xml$/, 'Header'], [/^word\/footer\d*\.xml$/, 'Footer'], [/^word\/comments\.xml$/, 'Comments'], [/^word\/(?:foot|end)notes\.xml$/, 'Footnotes']];
    return [{ where: '', text: flow(files['word/document.xml']) }, ...extra.flatMap(([find, where]) => names.filter(n => find.test(n)).map(n => ({ where, text: flow(files[n]) })))].filter((p, i) => !i || p.text.trim());
  }
  if (files['ppt/presentation.xml']) return [[/^ppt\/slides\/slide\d+\.xml$/, 'Slide'], [/^ppt\/notesSlides\/notesSlide\d+\.xml$/, 'Notes']].flatMap(([find, where]) => names.filter(n => (find as RegExp).test(n)).sort(byNumber).map((n, i) => ({ where: `${where} ${i + 1}`, text: flow(files[n]) })));
  if (files.mimetype?.includes('opendocument') && files['content.xml']) return [{ where: '', text: flow(files['content.xml']) }];
  return null;
}

// Text in whatever encoding it was saved in, or null when the bytes are not text.
export function decodeText(bytes: Uint8Array): string | null {
  const [a, b] = bytes;
  if ((a === 0xff && b === 0xfe) || (a === 0xfe && b === 0xff)) return new TextDecoder(a === 0xff ? 'utf-16le' : 'utf-16be').decode(bytes);
  const head = bytes.subarray(0, 65536);
  let odd = 0;
  for (const c of head) { if (!c) return null; if (c < 32 && c !== 9 && c !== 10 && c !== 13 && c !== 12 && c !== 27) odd++; }
  if (odd > head.length / 100) return null;
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { /* older encoding */ }
  let high = 0;
  for (const c of head) if (c > 127) high++;
  return high > head.length * 0.3 ? null : new TextDecoder('windows-1252').decode(bytes);
}

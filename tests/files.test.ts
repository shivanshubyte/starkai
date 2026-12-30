import assert from 'node:assert/strict';
import { test } from 'node:test';
import { auditParts, preview } from '../app/lib/audit.ts';
import { decodeText, officeParts } from '../app/lib/office.ts';

const kinds = async (parts: { where: string; text: string }[]) => (await auditParts(parts)).findings.map(f => f.what);

test('Word: a number split across styles is joined, and deleted text and comments are still read', async () => {
  const parts = officeParts({
    'word/document.xml': '<w:p><w:r><w:t>Paid 4111 </w:t></w:r><w:r><w:t>1111 1111 1111</w:t></w:r></w:p><w:p><w:del><w:r><w:delText>PAN ABCPN1234F</w:delText></w:r></w:del></w:p>',
    'word/comments.xml': '<w:p><w:r><w:t>SSN 219-09-9999 &amp; more</w:t></w:r></w:p>',
  })!;
  assert.deepEqual(await kinds(parts), ['Card number', 'PAN', 'Social Security number']);
});

test('Excel: scientific numbers, shared text, sheet order and row numbers', async () => {
  const parts = officeParts({
    'xl/workbook.xml': '<sheets><sheet name="A &amp; B" sheetId="1" r:id="rId2"/></sheets>',
    'xl/_rels/workbook.xml.rels': '<Relationship Id="rId2" Target="worksheets/sheet7.xml"/>',
    'xl/sharedStrings.xml': '<sst><si/><si><t>PAN ABCPN1234F</t></si></sst>',
    'xl/worksheets/sheet7.xml': '<row r="2"><c r="A2"><v>4.111111111111111E15</v></c></row><row r="9"><c r="A9" t="s"><v>1</v></c><c r="B9" t="s"><v>0</v></c></row>',
  })!;
  const { findings } = await auditParts(parts);
  assert.deepEqual(findings.map(f => `${f.what}: ${f.where}`), ['Card number: A & B, row 2', 'PAN: A & B, row 9']);
});

test('a zip that is not a document is not mistaken for one', () => assert.equal(officeParts({ 'notes.xml': '<a/>' }), null));

test('text is told apart from other bytes', () => {
  assert.equal(decodeText(new TextEncoder().encode('café ₹250')), 'café ₹250');
  assert.equal(decodeText(new Uint8Array([0xff, 0xfe, 0x50, 0, 0x41, 0])), 'PA');
  assert.equal(decodeText(new Uint8Array([0x63, 0x61, 0x66, 0xe9])), 'café');
  assert.equal(decodeText(new Uint8Array([1, 2, 0, 4, 200, 6])), null);
});

test('long files: nothing is lost where the text is cut, and line numbers stay right', async () => {
  const rows = Array.from({ length: 20000 }, (_, i) => (i % 100 === 7 ? 'card 4111 1111 1111 1111' : `row ${i} is ordinary text`));
  const text = rows.join('\n');
  const { findings } = await auditParts([{ where: 'Page 1', text }]);
  assert.equal(findings.length, 200);
  for (const f of findings) assert.equal(text.slice(f.start, f.end), '4111 1111 1111 1111');
  assert.equal(findings[199].where, 'Page 1, line 19908');
  assert.ok(preview([{ where: 'Page 1', text }], findings).split('\n').length <= 16);
});

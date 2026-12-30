# StarkAI

**Catch what your AI leaks.** Drop in a file or paste a chat. StarkAI finds card numbers, IDs and passwords, blacks them out, and shows which rule each one may break in India, the UK and the US.

Everything runs in your browser. Files are never uploaded.

**Try it: [starkai-gules.vercel.app](https://starkai-gules.vercel.app)**

![StarkAI after an audit: five leaks blacked out in a document](app/opengraph-image.png)

## What it does

- **Reads almost any file:** PDF, Word, Excel, PowerPoint, CSV, ZIP, code, photos and scanned pages. It also reads places people forget, such as hidden sheets, comments, speaker notes and deleted tracked changes.
- **Proves what it finds:** card numbers, Aadhaar numbers and IBANs carry a check digit, so StarkAI does the sum. An order number that looks like a card is left alone.
- **Writes a record:** each leak gets its place, the rule to check, the risk and what to do. You can download it as a CSV with the rules for all three countries.
- **Never calls an unread file clean:** if a file can't be opened, it says so and lists what was skipped.

## What it finds

| How | What |
| --- | --- |
| Proven with a check digit | Card numbers, Aadhaar numbers, IBANs |
| Matched by shape | PAN, Social Security and National Insurance numbers, access keys, private keys, emails, phone numbers |
| Read from the words around it | Passwords, card security codes, bank accounts |

## What it can't do

It doesn't find names, home addresses, health details or numbers written as words. It can misread handwriting and blurry photos, and it doesn't read audio or video. A clean result means none of these patterns were found, not that you are compliant. This is not legal advice.

## How it is built

- Next.js, React and TypeScript, with hand-written CSS
- The "How an audit runs" scene is plain WebGL2, with no 3D library. Scrolling drives it, forwards and backwards.
- [pdf.js](https://github.com/mozilla/pdf.js) reads PDFs, [Tesseract.js](https://github.com/naptha/tesseract.js) reads pictures and [fflate](https://github.com/101arrowz/fflate) opens Office files and ZIPs. All three are served from the site itself.

| File | What it holds |
| --- | --- |
| `app/lib/detect.ts` | The detectors and check-digit sums |
| `app/lib/extract.ts`, `app/lib/office.ts` | Turning files into text |
| `app/lib/rules.ts` | The rules, each with a link to its source |
| `app/_home/scene.ts` | The WebGL2 scene |

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # needs Node 22.18 or newer
```

The people in the samples are made up, and the numbers are published test numbers.

# StarkAI

**Catch what your AI leaks.** StarkAI is a compliance check for what a team gives to AI. Drop in a file or paste a chat. It blacks out card numbers, IDs and passwords, and shows which rule each one may break in India, the UK and the US. If you turn it on, a language model on your own computer also reads for meaning: inside information, patient details, misleading promises.

Everything runs on your machine. Files are never uploaded, and nothing trains an AI.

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

## Read for meaning with a local model

Some broken rules have no pattern. "Our bond pays a guaranteed 12 percent" holds no card number, but it breaks the FCA's rule on fair promotions. For these, StarkAI can ask a model running in [Ollama](https://ollama.com) on your own computer. It is off until you turn it on.

```bash
ollama pull llama3
git clone https://github.com/shivanshubyte/starkai && cd starkai
npm install && npm run dev
```

Open http://localhost:3000 and turn on **Read for meaning too**. Ollama refuses other web pages by default, so the check can't start from the public site by itself. Turning it off frees the memory straight away.

It checks 12 rules, four for each region, in `app/lib/policies.ts`. The model gives one verdict per paragraph and points to a sentence by number, so every quote comes from your text and is never written by the model. Numbers the pattern check has found are hidden from it.

**How good is it?** `npm run test:model` runs 24 messages written after the prompt was finished, 12 that break a rule and 12 that don't:

| Model | Caught | Named the right rule | False alarms | Typical message, M2 Mac |
| --- | --- | --- | --- | --- |
| Llama 3 8B | 12 of 12 | 11 of 12 | 3 of 12 | 4 seconds |
| Qwen 3.5 9B | 12 of 12 | 12 of 12 | 1 of 12 | 10 seconds |

This is a small test that we wrote ourselves, so expect worse on real messages. It reads the first 12,000 characters and marks one rule per paragraph.

## What it can't do

It doesn't find names, home addresses or numbers written as words. It can misread handwriting and blurry photos, and it doesn't read audio or video. The local model can be wrong in both directions. A clean result means nothing was found, not that you are compliant. This is not legal advice.

## How it is built

- Next.js, React and TypeScript, with hand-written CSS
- The "How an audit runs" scene is plain WebGL2, with no 3D library. Scrolling drives it, forwards and backwards.
- [pdf.js](https://github.com/mozilla/pdf.js) reads PDFs, [Tesseract.js](https://github.com/naptha/tesseract.js) reads pictures and [fflate](https://github.com/101arrowz/fflate) opens Office files and ZIPs. All three are served from the site itself.

| File | What it holds |
| --- | --- |
| `app/lib/detect.ts` | The detectors and check-digit sums |
| `app/lib/extract.ts`, `app/lib/office.ts` | Turning files into text |
| `app/lib/rules.ts` | The rules for each kind of leak, with a link to its source |
| `app/lib/policies.ts`, `app/lib/judge.ts` | The rules about meaning, and the local model that reads for them |
| `app/pricing` | The plans. Nothing is on sale yet; ticks show what works today |
| `app/_home/scene.ts` | The WebGL2 scene |

## Plan requests

The form on the pricing page goes to StarkAI's own inbox. To let the site send it, add an API key from [Resend](https://resend.com) to the hosting settings as `RESEND_API_KEY` and deploy again. The Resend account must belong to the inbox in `app/pricing/request.ts`. Without a key, the form opens an email that is already written, and the visitor presses send.

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # needs Node 22.18 or newer
npm run test:model   # needs Ollama
```

The people in the samples are made up, and the numbers are published test numbers.

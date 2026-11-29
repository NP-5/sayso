# SaySo — Voice-First Credit Ledger

**Say it. They say so. Done.**

A mobile-first web app that records credit entries in Indian shops — but only after **both** the shopkeeper and the customer confirm by voice. Built with plain Vite + vanilla JavaScript. No backend, no login, no database server. All data lives in the browser via IndexedDB.

## Why

Every ledger app records what one person says. He says one bag. You say two. SaySo records what **both** agreed to — sealed with a SHA-256 hash and shareable on WhatsApp so a copy exists outside either phone.

## Run

```bash
npm install
npm run dev
```

The app opens on the landing screen immediately with zero configuration.

## Languages

- தமிழ் (Tamil) — `ta-IN`
- हिन्दी (Hindi) — `hi-IN`
- English — `en-IN`

Shopkeeper and customer may pick different languages. The app listens with the Web Speech API and replies with `speechSynthesis`. Code-mixed speech (Tanglish, Hinglish) is handled by the extractor.

## LLM Extraction (optional)

The extractor (`src/extractor.js`) works without any API key using a built-in regex/heuristic mock that handles mixed-language input, number words (`aayiram`, `hazaar`, "five hundred"), units, customer names, totals, paid amounts, balance and due dates.

To use a real LLM (OpenAI-compatible chat completion), copy `.env.example` to `.env` and set:

```
VITE_LLM_API_KEY=your_key_here
```

When the key is missing or blank, a small amber banner appears: "LLM key not set — using demo extraction".

## Flow

1. **Landing** — Start / Watch demo / Dashboard.
2. **Language** — pick Tamil, Hindi or English. First use shows a one-line consent.
3. **Entry** — huge pulsing mic button. Live transcript. Text fallback always available.
4. **Check** — receipt-style card with big ₹ numbers. App reads it aloud. Yes / No by voice or buttons.
5. **Customer confirmation** — "Pass the phone to [name]". Customer picks their own language. App reads terms aloud. Yes / No by voice or buttons.
6. **Seal** — only after both say yes. Stamp animation, record ID `SS-XXXX`, SHA-256 hash, "Send to both on WhatsApp" deep link.
7. **Dashboard** — per-customer balances, ₹ confirmed vs ₹ unconfirmed strip, status chips (Paid/Partial/Unpaid, Pending/Confirmed/Due soon/Settled/Disputed), Verify + Tamper test per entry, search, due-soon reminders, voice commands ("Ramesh paid 300", "dispute").

## Demo Mode

From the landing page, "Watch demo" runs a fully scripted exchange (no mic required): a Tamil-speaking shopkeeper and a Hindi-speaking customer are simulated with timed auto-confirmation, extraction, sealing and WhatsApp link. Demo records are flagged and shown in grey italic with a DEMO chip.

## Tamper Detection

Every sealed record stores a SHA-256 hash of its content (`crypto.subtle`). The **Verify** button recomputes the hash and compares. The **Tamper test** button mutates one field in IndexedDB so you can watch Verify fail: "Changed ✗".

## Seed Data

On first run, 3 sample entries are seeded (kirana credit, mechanic advance, cement credit) so the dashboard is never empty.

## Tech

- Vite + vanilla JS, no framework
- Web Speech API (`SpeechRecognition`) for input
- `speechSynthesis` for spoken replies
- IndexedDB for persistence
- Web Crypto API for SHA-256 hashing
- No external UI library; CSS variables for theming (cream #FFF8EC, saffron #F4A300, text #1B1B1B, confirmed green #1E8E3E)

## Disclaimer

SaySo creates a proof record, not legal advice.

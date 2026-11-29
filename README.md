# SaySo

**Say it. They say so. Done.**

SaySo is a voice-first credit ledger for small shops in India. The shopkeeper speaks an entry, the customer hears it read back in their own language and confirms by voice, and only then is the record sealed and shared on WhatsApp.

Other ledger apps record what one person says. SaySo records what both agreed to.

## Run it (one command)

```
docker compose up --build
```

Then open http://localhost:3000 in **Chrome**.

No API keys or `.env` file are needed. The app starts and works with a built-in demo extractor. Without a key it shows a small "LLM key not set, using demo extraction" message.

Live demo: https://sayso-olive.vercel.app/

## Try it in 30 seconds

1. Open the app and tap **Watch demo**. It plays a full exchange with no microphone: a Tamil shopkeeper entry, a Hindi-speaking customer confirming, the sealed record, and the WhatsApp share link.
2. For a real try, tap **Start**, choose a language, allow the microphone, and say: "Ramesh took 2 bags of cement on credit, paid 500."
3. Open the **Dashboard**, press **Verify** on an entry ("Untampered ✓"), then press **Tamper test** and Verify again ("Changed ✗").

## How it works

1. The shopkeeper speaks the entry in Tamil, Hindi, English or a mix.
2. SaySo extracts the customer, items, quantity, total, amount paid and balance.
3. The shopkeeper checks a receipt card that is also read aloud.
4. The phone is passed to the customer, who hears the same terms in their own language and says yes or no.
5. Only when both say yes, the entry is sealed with a timestamp, an ID and a SHA-256 hash, and a WhatsApp share link is created for both people.
6. The dashboard shows balances per customer, status, and a Verify button that detects any change to a sealed record.

## What it depends on

| Dependency | Used for | If it fails or gets costly |
|---|---|---|
| Browser speech recognition (Web Speech API, Chrome) | Listening in ta-IN, hi-IN, en-IN | Needs internet in Chrome. Fallback: typed input and big Yes / No buttons |
| Browser speech synthesis | Reading entries aloud | Needs a voice installed for the language. Fallback: large on-screen text, English voice for numbers |
| Language model (optional, key not required) | Extracting entries from natural speech | Built-in extractor works without any key. Entries need explicit confirmation |
| WhatsApp share link | Sending the sealed copy | Plain link, no API and no cost |
| IndexedDB in the browser | Storing records offline | Data stays on the device |

## Languages

Tamil (ta-IN), Hindi (hi-IN) and English (en-IN), including mixed speech such as Tanglish and Hinglish. The shopkeeper and customer can use different languages.

## When things go wrong

- No speech heard: asks again, then shows a text box.
- Low confidence: reads the amount back and asks for confirmation.
- Misheard name: editable before confirming.
- No Tamil or Hindi voice on the device: shows the text in large letters.
- Microphone blocked or speech unsupported: typed input with Yes / No buttons.
- An entry is never sealed without a clear yes from both people.

## Configuration

Optional. Copy `project/.env.example` to `project/.env` and set `VITE_LLM_API_KEY` to use a language model for extraction. Never commit a real key.

## Built with

Vite and vanilla JavaScript, Web Speech API, Web Crypto (SHA-256), IndexedDB. No backend and no login. The app code is in the `project` folder.

## Limits

SaySo creates a proof record, not legal advice. It is a prototype: speech accuracy for Tamil and mixed speech in noisy shops will vary, and a copy shared on WhatsApp is what keeps a record outside either phone.

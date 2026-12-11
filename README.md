# Ivory Wild Listing Agent

Prototype for [Ivory Wild](https://ivorywildstudio.com), a luxury floral studio in Austin, TX. Upload or select a bouquet photo and generate a Shopify-ready listing in the studio brand voice, with deterministic pricing from a transparent formula.

Built by AccellionX.

## Setup

```bash
npm install
cp .env.example .env.local
```

Edit `.env.local`:

```
ANTHROPIC_API_KEY=your_key_here
ANTHROPIC_MODEL=claude-sonnet-5-5
```

Run locally:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Staff guide: [GUIDE.md](./GUIDE.md) or [/guide](http://localhost:3000/guide) in the app.

## What it does

1. Fetches live products from `ivorywildstudio.com/products.json` (cached in memory for the session).
2. Uses the five longest product descriptions as few-shot brand examples, plus editable rules in `/config`.
3. Calls Claude vision to analyze the bouquet and write listing copy (never prices).
4. Prices Shopify / Uber Eats / DoorDash in `/config/pricing.ts` and shows the full breakdown.

## Deploy to Vercel

1. Push this repo to GitHub (or import the folder in Vercel).
2. Create a new Vercel project from the repo. Framework preset: Next.js (zero extra config).
3. Add environment variables:
   - `ANTHROPIC_API_KEY`
   - `ANTHROPIC_MODEL` (optional; defaults to `claude-sonnet-5-5`)
4. Deploy.

## Config files (placeholders)

| Path | Purpose |
|------|---------|
| `config/brand-voice.md` | Voice and structure |
| `config/naming-rules.md` | Naming and tags |
| `config/pricing.ts` | Stem costs, markup, channel uplift |

Replace placeholders with Ivory Wild brand files and real costs before production use.

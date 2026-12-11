# Ivory Wild Listing Agent Guide

A short operating guide for shop owners and new staff. No technical background needed.

## What this agent does

You give it a bouquet photo. It writes a Shopify-ready product listing in the Ivory Wild voice: name, description, SEO fields, tags, and handle. It also estimates stems and suggests Shopify, Uber Eats, and DoorDash prices.

**Important:** The AI never sets the price. Prices always come from the formula in `/config/pricing.ts`.

## How to run it

1. Open the app (locally or on Vercel).
2. On the left, click a photo from the Ivory Wild catalog, **or** upload a new bouquet photo.
3. Click **Generate listing**.
4. On the right, review listing fields (copy buttons), the price card and breakdown, and the analysis card (yellow **Confirm with florist** means a flower guess is uncertain).
5. If a flag says stems are estimated, confirm stem counts with a florist before publishing the price.
6. Click **Copy all for Shopify**, paste into Shopify, or use **Download Shopify CSV** for import.
7. Use **Regenerate** if the first draft is off.
8. **Batch mode** lets you select up to 3 catalog photos and generate them one after another.

## Updating brand voice, naming, and pricing

Open these files in the project (or ask your developer to):

| File | What it controls |
|------|------------------|
| `/config/brand-voice.md` | Tone, length, structure of descriptions |
| `/config/naming-rules.md` | How products are named and tagged |
| `/config/pricing.ts` | Stem costs, labor, markup, app channel uplift |

These are labeled **PLACEHOLDER**. Replace them with Ivory Wild's real brand files and real costs before relying on prices.

After you edit a config file, restart the app (or redeploy) so the changes load.

## If the output looks off

- **Wrong tone:** Update `brand-voice.md` and regenerate. The agent also learns from her five longest real product descriptions.
- **Odd product name:** Update `naming-rules.md` with preferred patterns.
- **Wrong flowers or stem counts:** Trust the yellow flags. Confirm with a florist; do not publish an estimated price as final.
- **Catalog photos missing:** The public Shopify feed may be temporarily unavailable. Upload a photo instead.
- **Generation error:** Check that `ANTHROPIC_API_KEY` is set in `.env.local` (or Vercel env vars).

## Pricing reminder

- Formula: stem costs + vessel/wrap + labor, then markup, then clamped to her catalog bands.
- Uber Eats and DoorDash = Shopify price × channel uplift (default 1.25) to cover app commissions.
- Change numbers only in `/config/pricing.ts`, never by asking the AI for a price.

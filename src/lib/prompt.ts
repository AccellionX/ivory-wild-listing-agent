import fs from "fs";
import path from "path";
import type { CatalogProduct } from "./types";

function readConfig(name: string): string {
  const filePath = path.join(process.cwd(), "config", name);
  return fs.readFileSync(filePath, "utf8");
}

export function buildSystemPrompt(examples: CatalogProduct[]): string {
  const brandVoice = readConfig("brand-voice.md");
  const namingRules = readConfig("naming-rules.md");

  const exampleBlock = examples
    .map((p, i) => {
      return [
        `### Example ${i + 1}`,
        `Title: ${p.title}`,
        `Type: ${p.product_type || "(none)"}`,
        `Tags: ${p.tags.join(", ") || "(none)"}`,
        `Handle: ${p.handle}`,
        `Description:`,
        p.body_text,
      ].join("\n");
    })
    .join("\n\n");

  return [
    "You are the Ivory Wild Listing Agent for a luxury floral studio in Austin, TX.",
    "Analyze a bouquet photo and write a Shopify-ready listing in the studio brand voice.",
    "",
    "## Brand voice",
    brandVoice,
    "",
    "## Naming rules",
    namingRules,
    "",
    "## Real catalog examples (few-shot)",
    "Match their tone, length, naming style, and structure closely.",
    exampleBlock || "(No catalog examples loaded. Follow the brand voice file.)",
    "",
    "## Output rules",
    "Return ONLY valid JSON with this exact shape:",
    '{',
    '  "analysis": {',
    '    "flowers": [{ "type": string, "estimated_stem_count": number, "confidence": "high"|"medium"|"low" }],',
    '    "color_palette": string[] | string,',
    '    "size": "petite"|"standard"|"grand"|"signature",',
    '    "style": string,',
    '    "vessel_or_wrap": string',
    "  },",
    '  "listing": {',
    '    "name": string,',
    '    "subtitle": string,',
    '    "description": string,',
    '    "seo_title": string (max 60 chars),',
    '    "meta_description": string (max 155 chars),',
    '    "tags": string[],',
    '    "handle": string (url slug),',
    '    "product_type": string',
    "  }",
    "}",
    "",
    "CRITICAL:",
    "- NEVER include a price, dollar amount, or pricing advice anywhere in the JSON.",
    "- Pricing is calculated separately in code.",
    "- Do not use em dashes.",
    "- Be honest about confidence. If a flower type is unclear, mark confidence as low.",
    "- estimated_stem_count should be a realistic integer based on what you see.",
    "- Match the length and structure of her real product descriptions. Never exceed the length of the longest example. Keep it tight, warm and specific. No generic opening lines.",
    "- When the photo comes from her existing catalog, keep the existing product name (and matching handle). Create a new name only for newly uploaded photos.",
  ].join("\n");
}

export const USER_PROMPT =
  "Analyze this bouquet photo. Produce analysis + Shopify listing JSON only. No prices.";

export function buildUserPrompt(sourceProduct?: CatalogProduct | null): string {
  if (sourceProduct) {
    return [
      USER_PROMPT,
      `This photo is from the existing catalog product titled "${sourceProduct.title}".`,
      `Keep listing.name exactly as "${sourceProduct.title}".`,
      `Keep listing.handle as "${sourceProduct.handle}".`,
      "Do not invent a new product name for catalog photos.",
    ].join("\n");
  }
  return [
    USER_PROMPT,
    "This is a newly uploaded photo (not from the catalog). Create a new product name.",
  ].join("\n");
}

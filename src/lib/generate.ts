import Anthropic from "@anthropic-ai/sdk";
import { calculatePrice, type BouquetSize } from "../../config/pricing";
import { buildSystemPrompt, buildUserPrompt } from "./prompt";
import { fetchIvoryWildProducts } from "./products";
import {
  GenerateOutputSchema,
  type CatalogProduct,
  type GenerateResult,
} from "./types";

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fence ? fence[1].trim() : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON object found");
  return JSON.parse(candidate.slice(start, end + 1));
}

function normalizeOutput(raw: unknown) {
  const parsed = GenerateOutputSchema.parse(raw);
  const palette = parsed.analysis.color_palette;
  parsed.analysis.color_palette = Array.isArray(palette)
    ? palette
    : String(palette)
        .split(/[,/|]/)
        .map((s) => s.trim())
        .filter(Boolean);

  parsed.listing.seo_title = parsed.listing.seo_title.slice(0, 60);
  parsed.listing.meta_description = parsed.listing.meta_description.slice(0, 155);
  parsed.listing.handle = parsed.listing.handle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  // Strip accidental prices from listing text
  const pricePattern = /\$\s?\d[\d,]*(?:\.\d{2})?/g;
  parsed.listing.description = parsed.listing.description.replace(pricePattern, "").replace(/ {2,}/g, " ").trim();
  parsed.listing.subtitle = parsed.listing.subtitle.replace(pricePattern, "").trim();
  parsed.listing.name = parsed.listing.name.replace(pricePattern, "").trim();

  return parsed;
}

async function imageUrlToBase64(url: string): Promise<{ mediaType: string; data: string }> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not download image (${res.status})`);
  const contentType = res.headers.get("content-type") || "image/jpeg";
  const mediaType = contentType.split(";")[0].trim();
  const buf = Buffer.from(await res.arrayBuffer());
  return { mediaType, data: buf.toString("base64") };
}

function resolveMediaType(mime: string | undefined, filename?: string): string {
  if (mime && mime.startsWith("image/")) return mime;
  const lower = (filename || "").toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  return "image/jpeg";
}

export async function generateListing(input: {
  imageUrl?: string;
  imageBase64?: string;
  mediaType?: string;
  filename?: string;
  sourceProduct?: CatalogProduct | null;
}): Promise<GenerateResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("Missing Anthropic API key");
  }

  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

  let mediaType = resolveMediaType(input.mediaType, input.filename);
  let data = input.imageBase64;
  let imageSrc = input.imageUrl || "";

  if (!data && input.imageUrl) {
    const fetched = await imageUrlToBase64(input.imageUrl);
    mediaType = fetched.mediaType.startsWith("image/") ? fetched.mediaType : "image/jpeg";
    data = fetched.data;
    imageSrc = input.imageUrl;
  }

  if (!data) {
    throw new Error("Provide an image URL or uploaded file.");
  }

  if (!imageSrc) {
    imageSrc = `data:${mediaType};base64,${data.slice(0, 32)}...`;
  }

  const catalog = await fetchIvoryWildProducts();
  const examples = catalog.examples;
  const system = buildSystemPrompt(examples);

  const client = new Anthropic({ apiKey });
  const userPrompt = buildUserPrompt(input.sourceProduct);

  const callModel = async (extra?: string) => {
    const response = await client.messages.create({
      model,
      max_tokens: 2000,
      system,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: mediaType as "image/jpeg" | "image/png" | "image/gif" | "image/webp",
                data,
              },
            },
            {
              type: "text",
              text: extra ? `${userPrompt}\n\n${extra}` : userPrompt,
            },
          ],
        },
      ],
    });

    const text = response.content
      .filter((b) => b.type === "text")
      .map((b) => (b.type === "text" ? b.text : ""))
      .join("\n");
    return text;
  };

  let parsed;
  try {
    const text = await callModel();
    parsed = normalizeOutput(extractJson(text));
  } catch (firstErr) {
    const text = await callModel(
      "Your previous reply was invalid. Reply with a single valid JSON object only, matching the required schema. No markdown, no commentary."
    );
    try {
      parsed = normalizeOutput(extractJson(text));
    } catch {
      const message =
        firstErr instanceof Error ? firstErr.message : "Invalid model response";
      throw new Error(`Could not parse listing JSON after retry. ${message}`);
    }
  }

  const pricing = calculatePrice({
    flowers: parsed.analysis.flowers,
    size: parsed.analysis.size as BouquetSize,
    vesselOrWrap: parsed.analysis.vessel_or_wrap,
    productType: parsed.listing.product_type,
  });

  // Prefer a displayable data URL for uploads
  const displaySrc =
    input.imageUrl ||
    (input.imageBase64 ? `data:${mediaType};base64,${input.imageBase64}` : imageSrc);

  return {
    analysis: parsed.analysis,
    listing: parsed.listing,
    pricing,
    imageSrc: displaySrc,
    sourceProduct: input.sourceProduct ?? null,
  };
}

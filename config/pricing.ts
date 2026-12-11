/**
 * PLACEHOLDER PRICING FORMULA
 * Replace stem costs, fees, markup, and channel uplifts with Ivory Wild's real numbers.
 * Prices are computed only in code. The AI must never output a price.
 *
 * Calibrated so typical catalog bouquets land within ~10% of real Shopify
 * prices before band clamping (safety net only).
 */

export type BouquetSize = "petite" | "standard" | "grand" | "signature";
export type VesselKind = "wrap" | "vase" | "hat_box" | "basket" | "gift_set" | "none";

/** PLACEHOLDER: stem cost table (USD per stem) */
export const STEM_COST: Record<string, number> = {
  roses: 2.1,
  "garden roses": 2.8,
  peonies: 4,
  ranunculus: 2.5,
  hydrangea: 10,
  marigold: 0.5,
  chrysanthemum: 0.5,
  foliage: 0.2,
  greenery: 0.8,
  filler: 1.2,
  default: 1.5,
};

/** PLACEHOLDER: vessel / wrap costs */
export const VESSEL_COST: Record<VesselKind, number> = {
  wrap: 3,
  vase: 12,
  hat_box: 22,
  basket: 28,
  gift_set: 35,
  none: 0,
};

/** PLACEHOLDER: labor fee by size */
export const LABOR_FEE: Record<BouquetSize, number> = {
  petite: 16,
  standard: 18,
  grand: 28,
  signature: 32,
};

/** PLACEHOLDER: markup on base cost */
export const MARKUP = 1.85;

/** PLACEHOLDER: delivery-app commission uplift (Uber Eats / DoorDash) */
export const CHANNEL_UPLIFT = 1.25;

/** Observed Shopify price bands from her catalog (safety-net clamps only) */
export const PRICE_BANDS = {
  petite: { min: 40, max: 120 },
  standard: { min: 50, max: 200 },
  signature: { min: 176 },
  basket: { min: 208 },
  gift_set: { min: 228 },
} as const;

export type StemInput = {
  type: string;
  estimated_stem_count: number;
  confidence: "high" | "medium" | "low";
};

export type PriceBreakdown = {
  stemLines: { type: string; count: number; unitCost: number; lineTotal: number; confidence: string }[];
  stemSubtotal: number;
  vesselKind: VesselKind;
  vesselCost: number;
  size: BouquetSize;
  laborFee: number;
  baseCost: number;
  markup: number;
  rawShopifyPrice: number;
  shopifyPrice: number;
  channelUplift: number;
  uberEatsPrice: number;
  doorDashPrice: number;
  bandApplied: string;
  clampApplied: boolean;
  isEstimate: boolean;
  lowConfidenceFlowers: string[];
};

function normalizeFlowerKey(type: string): string {
  const t = type.toLowerCase().trim();
  if (t.includes("garden rose")) return "garden roses";
  if (t.includes("rose")) return "roses";
  if (t.includes("peon")) return "peonies";
  if (t.includes("ranuncul")) return "ranunculus";
  if (t.includes("hydrange")) return "hydrangea";
  if (t.includes("foliage") || t.includes("leaf") || t.includes("leaves")) return "foliage";
  if (t.includes("marigold")) return "marigold";
  if (t.includes("chrysanthemum") || /\bmums?\b/.test(t)) return "chrysanthemum";
  if (t.includes("eucalyptus") || t.includes("greenery") || t.includes("fern") || t.includes("ruscus"))
    return "greenery";
  if (t.includes("spray") || t.includes("filler") || t.includes("statice") || t.includes("baby"))
    return "filler";
  return STEM_COST[t] != null ? t : "default";
}

function stemUnitCost(type: string): number {
  const key = normalizeFlowerKey(type);
  return STEM_COST[key] ?? STEM_COST.default;
}

function inferVessel(vesselOrWrap: string | undefined, productType?: string): VesselKind {
  const raw = `${vesselOrWrap ?? ""} ${productType ?? ""}`.toLowerCase();
  if (raw.includes("gift set") || raw.includes("gift_set")) return "gift_set";
  if (raw.includes("basket")) return "basket";
  if (raw.includes("hat box") || raw.includes("hatbox") || (raw.includes("box") && !raw.includes("gift")))
    return "hat_box";
  // Prefer wrap when paper/ribbon/wrap is present (photos often show a vase behind a wrapped bouquet)
  if (raw.includes("wrap") || raw.includes("paper") || raw.includes("ribbon")) return "wrap";
  if (raw.includes("vase") || raw.includes("vessel")) return "vase";
  return "wrap";
}

function applyBand(
  price: number,
  size: BouquetSize,
  vessel: VesselKind
): { price: number; bandApplied: string; clampApplied: boolean } {
  let next = price;
  let bandApplied = "";

  if (vessel === "gift_set") {
    next = Math.max(price, PRICE_BANDS.gift_set.min);
    bandApplied = `gift set floor $${PRICE_BANDS.gift_set.min}+`;
  } else if (vessel === "basket") {
    next = Math.max(price, PRICE_BANDS.basket.min);
    bandApplied = `basket floor $${PRICE_BANDS.basket.min}+`;
  } else if (size === "signature" || size === "grand") {
    next = Math.max(price, PRICE_BANDS.signature.min);
    bandApplied = `signature floor $${PRICE_BANDS.signature.min}+`;
  } else if (size === "petite") {
    next = Math.min(Math.max(price, PRICE_BANDS.petite.min), PRICE_BANDS.petite.max);
    bandApplied = `petite band $${PRICE_BANDS.petite.min}-$${PRICE_BANDS.petite.max}`;
  } else {
    next = Math.min(Math.max(price, PRICE_BANDS.standard.min), PRICE_BANDS.standard.max);
    bandApplied = `standard band $${PRICE_BANDS.standard.min}-$${PRICE_BANDS.standard.max}`;
  }

  return {
    price: next,
    bandApplied,
    clampApplied: next !== price,
  };
}

export function calculatePrice(input: {
  flowers: StemInput[];
  size: BouquetSize;
  vesselOrWrap?: string;
  productType?: string;
}): PriceBreakdown {
  const vesselKind = inferVessel(input.vesselOrWrap, input.productType);
  const stemLines = input.flowers.map((f) => {
    const count = Math.max(0, Math.round(f.estimated_stem_count || 0));
    const unitCost = stemUnitCost(f.type);
    return {
      type: f.type,
      count,
      unitCost,
      lineTotal: +(count * unitCost).toFixed(2),
      confidence: f.confidence,
    };
  });

  const stemSubtotal = +stemLines.reduce((s, l) => s + l.lineTotal, 0).toFixed(2);
  const vesselCost = VESSEL_COST[vesselKind];
  const laborFee = LABOR_FEE[input.size] ?? LABOR_FEE.standard;
  const baseCost = +(stemSubtotal + vesselCost + laborFee).toFixed(2);
  const rawShopifyPrice = Math.round(baseCost * MARKUP);
  const { price: shopifyPrice, bandApplied, clampApplied } = applyBand(
    rawShopifyPrice,
    input.size,
    vesselKind
  );
  const uberEatsPrice = Math.round(shopifyPrice * CHANNEL_UPLIFT);
  const doorDashPrice = Math.round(shopifyPrice * CHANNEL_UPLIFT);
  const lowConfidenceFlowers = input.flowers
    .filter((f) => f.confidence === "low" || f.confidence === "medium")
    .map((f) => f.type);
  const isEstimate = lowConfidenceFlowers.length > 0;

  return {
    stemLines,
    stemSubtotal,
    vesselKind,
    vesselCost,
    size: input.size,
    laborFee,
    baseCost,
    markup: MARKUP,
    rawShopifyPrice,
    shopifyPrice,
    channelUplift: CHANNEL_UPLIFT,
    uberEatsPrice,
    doorDashPrice,
    bandApplied,
    clampApplied,
    isEstimate,
    lowConfidenceFlowers,
  };
}

/**
 * PLACEHOLDER PRICING FORMULA
 * Replace stem costs, fees, markup, and channel uplifts with Ivory Wild's real numbers.
 * Prices are computed only in code. The AI must never output a price.
 */

export type BouquetSize = "petite" | "standard" | "grand" | "signature";
export type VesselKind = "wrap" | "vase" | "hat_box" | "basket" | "gift_set" | "none";

/** PLACEHOLDER: stem cost table (USD per stem) */
export const STEM_COST: Record<string, number> = {
  roses: 3.5,
  "garden roses": 5.5,
  peonies: 7,
  ranunculus: 4.5,
  hydrangea: 8,
  greenery: 1.5,
  filler: 2,
  default: 4,
};

/** PLACEHOLDER: vessel / wrap costs */
export const VESSEL_COST: Record<VesselKind, number> = {
  wrap: 4,
  vase: 18,
  hat_box: 28,
  basket: 35,
  gift_set: 40,
  none: 0,
};

/** PLACEHOLDER: labor fee by size */
export const LABOR_FEE: Record<BouquetSize, number> = {
  petite: 18,
  standard: 28,
  grand: 42,
  signature: 55,
};

/** PLACEHOLDER: markup on base cost */
export const MARKUP = 2.4;

/** PLACEHOLDER: delivery-app commission uplift (Uber Eats / DoorDash) */
export const CHANNEL_UPLIFT = 1.25;

/** Observed Shopify price bands from her catalog (used as clamps / floors) */
export const PRICE_BANDS = {
  standard: { min: 89, max: 143 },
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
  shopifyPrice: number;
  channelUplift: number;
  uberEatsPrice: number;
  doorDashPrice: number;
  bandApplied: string;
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
  if (raw.includes("hat") || raw.includes("box")) return "hat_box";
  if (raw.includes("vase") || raw.includes("vessel")) return "vase";
  if (raw.includes("wrap") || raw.includes("paper") || raw.includes("ribbon")) return "wrap";
  return "wrap";
}

function applyBand(
  price: number,
  size: BouquetSize,
  vessel: VesselKind
): { price: number; bandApplied: string } {
  if (vessel === "gift_set") {
    return {
      price: Math.max(price, PRICE_BANDS.gift_set.min),
      bandApplied: `gift set floor $${PRICE_BANDS.gift_set.min}+`,
    };
  }
  if (vessel === "basket") {
    return {
      price: Math.max(price, PRICE_BANDS.basket.min),
      bandApplied: `basket floor $${PRICE_BANDS.basket.min}+`,
    };
  }
  if (size === "signature" || size === "grand") {
    return {
      price: Math.max(price, PRICE_BANDS.signature.min),
      bandApplied: `signature floor $${PRICE_BANDS.signature.min}+`,
    };
  }
  // standard / petite: clamp into her everyday bouquet band
  const clamped = Math.min(
    Math.max(price, PRICE_BANDS.standard.min),
    PRICE_BANDS.standard.max
  );
  return {
    price: clamped,
    bandApplied: `standard band $${PRICE_BANDS.standard.min}-$${PRICE_BANDS.standard.max}`,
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
  const rawShopify = Math.round(baseCost * MARKUP);
  const { price: shopifyPrice, bandApplied } = applyBand(rawShopify, input.size, vesselKind);
  const uberEatsPrice = Math.round(shopifyPrice * CHANNEL_UPLIFT);
  const doorDashPrice = Math.round(shopifyPrice * CHANNEL_UPLIFT);
  const lowConfidenceFlowers = input.flowers
    .filter((f) => f.confidence === "low")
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
    shopifyPrice,
    channelUplift: CHANNEL_UPLIFT,
    uberEatsPrice,
    doorDashPrice,
    bandApplied,
    isEstimate,
    lowConfidenceFlowers,
  };
}

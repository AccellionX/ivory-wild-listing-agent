import { toShopifyHtml } from "./html";
import type { GenerateResult } from "./types";

function csvEscape(value: string | number): string {
  const s = String(value ?? "");
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

const HEADERS = [
  "Handle",
  "Title",
  "Body (HTML)",
  "Vendor",
  "Product Category",
  "Type",
  "Tags",
  "Published",
  "Variant Price",
  "Image Src",
  "SEO Title",
  "SEO Description",
] as const;

export function listingToCsvRow(result: GenerateResult): string[] {
  const { listing, pricing, imageSrc } = result;
  return [
    listing.handle,
    listing.name,
    toShopifyHtml(listing.description),
    "Ivory Wild",
    "",
    listing.product_type,
    listing.tags.join(", "),
    "TRUE",
    String(pricing.shopifyPrice),
    imageSrc.startsWith("data:") ? "" : imageSrc,
    listing.seo_title,
    listing.meta_description,
  ];
}

export function buildShopifyCsv(results: GenerateResult[]): string {
  const lines = [
    HEADERS.join(","),
    ...results.map((r) => listingToCsvRow(r).map(csvEscape).join(",")),
  ];
  return lines.join("\n");
}

export function downloadCsv(filename: string, results: GenerateResult[]) {
  const blob = new Blob([buildShopifyCsv(results)], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

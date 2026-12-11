import { stripHtml } from "./html";
import type { CatalogProduct } from "./types";

type Cache = {
  products: CatalogProduct[];
  fetchedAt: number;
  examples: CatalogProduct[];
};

let cache: Cache | null = null;

type ShopifyProduct = {
  id: number;
  title: string;
  handle: string;
  body_html: string;
  product_type: string;
  tags: string[] | string;
  variants?: { price: string }[];
  images?: { src: string }[];
};

function parseTags(tags: string[] | string): string[] {
  if (Array.isArray(tags)) return tags;
  return tags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

export function parseShopifyProduct(p: ShopifyProduct): CatalogProduct {
  const images = (p.images || []).map((i) => i.src).filter(Boolean);
  return {
    id: p.id,
    title: p.title,
    handle: p.handle,
    body_html: p.body_html || "",
    body_text: stripHtml(p.body_html || ""),
    product_type: p.product_type || "",
    tags: parseTags(p.tags || []),
    price: p.variants?.[0]?.price ?? null,
    image: images[0] ?? null,
    images,
  };
}

export function pickVoiceExamples(products: CatalogProduct[], n = 5): CatalogProduct[] {
  return [...products]
    .filter((p) => p.body_text.length > 40)
    .sort((a, b) => b.body_text.length - a.body_text.length)
    .slice(0, n);
}

export function getCachedProducts(): Cache | null {
  return cache;
}

export function setCachedProducts(products: CatalogProduct[]): Cache {
  cache = {
    products,
    fetchedAt: Date.now(),
    examples: pickVoiceExamples(products),
  };
  return cache;
}

export function clearProductCache() {
  cache = null;
}

export async function fetchIvoryWildProducts(): Promise<{
  ok: boolean;
  products: CatalogProduct[];
  examples: CatalogProduct[];
  error?: string;
  fromCache?: boolean;
}> {
  if (cache) {
    return {
      ok: true,
      products: cache.products,
      examples: cache.examples,
      fromCache: true,
    };
  }

  try {
    const res = await fetch("https://ivorywildstudio.com/products.json?limit=250", {
      headers: {
        Accept: "application/json",
        "User-Agent": "IvoryWildListingAgent/1.0",
      },
      next: { revalidate: 0 },
    });

    if (!res.ok) {
      return {
        ok: false,
        products: [],
        examples: [],
        error: `Could not load the catalog (HTTP ${res.status}). You can still upload a photo.`,
      };
    }

    const data = (await res.json()) as { products?: ShopifyProduct[] };
    const products = (data.products || []).map(parseShopifyProduct);
    const stored = setCachedProducts(products);
    return {
      ok: true,
      products: stored.products,
      examples: stored.examples,
    };
  } catch {
    return {
      ok: false,
      products: [],
      examples: [],
      error: "Could not reach ivorywildstudio.com. You can still upload a photo.",
    };
  }
}

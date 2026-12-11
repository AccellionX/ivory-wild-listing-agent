import { z } from "zod";
import type { PriceBreakdown } from "../../config/pricing";

export type CatalogProduct = {
  id: number;
  title: string;
  handle: string;
  body_html: string;
  body_text: string;
  product_type: string;
  tags: string[];
  price: string | null;
  image: string | null;
  images: string[];
};

export const AnalysisSchema = z.object({
  flowers: z.array(
    z.object({
      type: z.string(),
      estimated_stem_count: z.number(),
      confidence: z.enum(["high", "medium", "low"]),
    })
  ),
  color_palette: z.array(z.string()).or(z.string()),
  size: z.enum(["petite", "standard", "grand", "signature"]),
  style: z.string(),
  vessel_or_wrap: z.string(),
});

export const ListingSchema = z.object({
  name: z.string(),
  subtitle: z.string(),
  description: z.string(),
  seo_title: z.string().max(80),
  meta_description: z.string().max(200),
  tags: z.array(z.string()),
  handle: z.string(),
  product_type: z.string(),
});

export const GenerateOutputSchema = z.object({
  analysis: AnalysisSchema,
  listing: ListingSchema,
});

export type Analysis = z.infer<typeof AnalysisSchema>;
export type Listing = z.infer<typeof ListingSchema>;
export type GenerateOutput = z.infer<typeof GenerateOutputSchema>;

export type GenerateResult = {
  analysis: Analysis;
  listing: Listing;
  pricing: PriceBreakdown;
  imageSrc: string;
  sourceProduct?: CatalogProduct | null;
};

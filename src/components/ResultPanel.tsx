"use client";

import type { GenerateResult } from "@/lib/types";
import { AnalysisCard } from "./AnalysisCard";
import { FieldRow } from "./FieldRow";
import { PriceCard } from "./PriceCard";
import { CopyButton } from "./CopyButton";
import { stripHtml } from "@/lib/html";

export function ResultPanel({
  result,
  onRegenerate,
  busy,
}: {
  result: GenerateResult;
  onRegenerate?: () => void;
  busy: boolean;
}) {
  const allShopifyText = [
    `Title: ${result.listing.name}`,
    `Subtitle: ${result.listing.subtitle}`,
    `Handle: ${result.listing.handle}`,
    `Type: ${result.listing.product_type}`,
    `Tags: ${result.listing.tags.join(", ")}`,
    `SEO Title: ${result.listing.seo_title}`,
    `SEO Description: ${result.listing.meta_description}`,
    `Price: ${result.pricing.shopifyPrice}`,
    "",
    result.listing.description,
  ].join("\n");

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center gap-3">
        <CopyButton text={allShopifyText} label="Copy all for Shopify" />
        {onRegenerate && (
          <button
            type="button"
            onClick={onRegenerate}
            disabled={busy}
            className="text-xs uppercase tracking-wide border border-forest/25 text-forest px-3 py-1.5 hover:bg-forest/5 disabled:opacity-50"
          >
            Regenerate
          </button>
        )}
      </div>

      <div className="aspect-[4/5] max-h-[420px] overflow-hidden bg-ivory-deep border border-forest/10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={result.imageSrc} alt={result.listing.name} className="w-full h-full object-cover" />
      </div>

      <section className="border border-forest/10 p-5 bg-white/50">
        <h3 className="font-serif text-2xl text-forest mb-2">Generated listing</h3>
        <FieldRow label="Name" value={result.listing.name} />
        <FieldRow label="Subtitle" value={result.listing.subtitle} />
        <FieldRow label="Description" value={result.listing.description} multiline />
        <FieldRow label="SEO title" value={result.listing.seo_title} />
        <FieldRow label="Meta description" value={result.listing.meta_description} />
        <FieldRow label="Tags" value={result.listing.tags.join(", ")} />
        <FieldRow label="Handle" value={result.listing.handle} />
        <FieldRow label="Product type" value={result.listing.product_type} />
      </section>

      <PriceCard pricing={result.pricing} />
      <AnalysisCard analysis={result.analysis} />

      {result.sourceProduct && (
        <section className="border border-forest/10 p-5 bg-white/50">
          <h3 className="font-serif text-2xl text-forest mb-4">Current listing vs Agent listing</h3>
          <div className="grid md:grid-cols-2 gap-6">
            <CompareCol
              title="Current (Shopify)"
              name={result.sourceProduct.title}
              description={result.sourceProduct.body_text || stripHtml(result.sourceProduct.body_html)}
              type={result.sourceProduct.product_type}
              tags={result.sourceProduct.tags.join(", ")}
              price={result.sourceProduct.price ? `$${result.sourceProduct.price}` : "n/a"}
            />
            <CompareCol
              title="Agent"
              name={result.listing.name}
              description={result.listing.description}
              type={result.listing.product_type}
              tags={result.listing.tags.join(", ")}
              price={`$${result.pricing.shopifyPrice}${result.pricing.isEstimate ? " (est.)" : ""}`}
            />
          </div>
        </section>
      )}
    </div>
  );
}

function CompareCol({
  title,
  name,
  description,
  type,
  tags,
  price,
}: {
  title: string;
  name: string;
  description: string;
  type: string;
  tags: string;
  price: string;
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-[0.14em] text-forest/55 mb-3">{title}</p>
      <p className="font-serif text-xl text-forest mb-2">{name}</p>
      <p className="text-sm text-ink/80 whitespace-pre-wrap leading-relaxed mb-3">{description}</p>
      <p className="text-xs text-forest/60">Type: {type || "n/a"}</p>
      <p className="text-xs text-forest/60">Tags: {tags || "n/a"}</p>
      <p className="text-xs text-forest/60">Price: {price}</p>
    </div>
  );
}

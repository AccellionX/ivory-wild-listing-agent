"use client";

import type { PriceBreakdown } from "../../config/pricing";

export function PriceCard({ pricing }: { pricing: PriceBreakdown }) {
  return (
    <section className="bg-ivory-deep/40 border border-forest/10 p-5">
      <div className="flex items-start justify-between gap-3 mb-4">
        <h3 className="font-serif text-2xl text-forest">Pricing</h3>
        {pricing.isEstimate && (
          <span className="text-xs bg-amber-100 text-amber-900 border border-amber-300 px-2 py-1">
            Estimated, confirm stems
          </span>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3 mb-5">
        <PriceTile
          label="Shopify"
          amount={pricing.shopifyPrice}
          note={
            pricing.isEstimate
              ? "Estimated, confirm stem count before publishing."
              : undefined
          }
        />
        <PriceTile label="Uber Eats" amount={pricing.uberEatsPrice} />
        <PriceTile label="DoorDash" amount={pricing.doorDashPrice} />
      </div>

      <div className="space-y-1.5 text-sm text-ink/80">
        <p className="text-xs uppercase tracking-[0.14em] text-forest/55 mb-2">Breakdown</p>
        {pricing.stemLines.map((line) => (
          <div key={`${line.type}-${line.count}`} className="flex justify-between gap-4">
            <span>
              {line.type} × {line.count}
              {(line.confidence === "low" || line.confidence === "medium") && (
                <span className="ml-2 text-amber-800 text-xs">Confirm with florist</span>
              )}
            </span>
            <span>${line.lineTotal.toFixed(2)}</span>
          </div>
        ))}
        <div className="flex justify-between gap-4">
          <span>Vessel / wrap ({pricing.vesselKind.replace("_", " ")})</span>
          <span>${pricing.vesselCost.toFixed(2)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span>Labor ({pricing.size})</span>
          <span>${pricing.laborFee.toFixed(2)}</span>
        </div>
        <div className="flex justify-between gap-4 border-t border-forest/10 pt-2 mt-2">
          <span>Base cost</span>
          <span>${pricing.baseCost.toFixed(2)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span>× Markup ({pricing.markup})</span>
          <span>${pricing.rawShopifyPrice}</span>
        </div>
        {pricing.clampApplied && (
          <div className="flex justify-between gap-4">
            <span>Band clamp</span>
            <span>{pricing.bandApplied}</span>
          </div>
        )}
        <div className="flex justify-between gap-4">
          <span>Channel uplift ×{pricing.channelUplift}</span>
          <span>Uber / DoorDash</span>
        </div>
        <p className="text-xs text-forest/50 pt-2">
          Demo pricing. Your real pricing rules get set up with you during the project.
        </p>
      </div>
    </section>
  );
}

function PriceTile({
  label,
  amount,
  note,
}: {
  label: string;
  amount: number;
  note?: string;
}) {
  return (
    <div className="bg-ivory border border-blush/40 p-3 text-center">
      <div className="text-[10px] uppercase tracking-[0.16em] text-forest/55 mb-1">{label}</div>
      <div className="font-serif text-2xl text-forest">${amount}</div>
      {note && <p className="text-[10px] text-amber-900 mt-1.5 leading-snug">{note}</p>}
    </div>
  );
}

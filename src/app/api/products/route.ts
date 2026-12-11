import { NextResponse } from "next/server";
import { fetchIvoryWildProducts } from "@/lib/products";

export const dynamic = "force-dynamic";

export async function GET() {
  const result = await fetchIvoryWildProducts();

  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false,
        products: [],
        examples: [],
        error: result.error,
      },
      { status: 200 }
    );
  }

  return NextResponse.json({
    ok: true,
    products: result.products,
    examples: result.examples.map((p) => ({
      title: p.title,
      handle: p.handle,
      body_text: p.body_text,
    })),
    fromCache: result.fromCache ?? false,
  });
}

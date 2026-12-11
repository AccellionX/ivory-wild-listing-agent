import { NextResponse } from "next/server";
import { generateListing } from "@/lib/generate";
import { fetchIvoryWildProducts } from "@/lib/products";
import type { CatalogProduct } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") || "";

    let imageUrl: string | undefined;
    let imageBase64: string | undefined;
    let mediaType: string | undefined;
    let filename: string | undefined;
    let sourceHandle: string | undefined;

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      sourceHandle = (form.get("sourceHandle") as string) || undefined;
      imageUrl = (form.get("imageUrl") as string) || undefined;
      const file = form.get("image");
      if (file && typeof file !== "string") {
        const blob = file as File;
        filename = blob.name;
        mediaType = blob.type;
        const buf = Buffer.from(await blob.arrayBuffer());
        imageBase64 = buf.toString("base64");
      }
    } else {
      const body = (await req.json()) as {
        imageUrl?: string;
        imageBase64?: string;
        mediaType?: string;
        sourceHandle?: string;
      };
      imageUrl = body.imageUrl;
      imageBase64 = body.imageBase64;
      mediaType = body.mediaType;
      sourceHandle = body.sourceHandle;
    }

    let sourceProduct: CatalogProduct | null = null;
    if (sourceHandle) {
      const catalog = await fetchIvoryWildProducts();
      sourceProduct = catalog.products.find((p) => p.handle === sourceHandle) ?? null;
      if (!imageUrl && !imageBase64 && sourceProduct?.image) {
        imageUrl = sourceProduct.image;
      }
    }

    const result = await generateListing({
      imageUrl,
      imageBase64,
      mediaType,
      filename,
      sourceProduct,
    });

    return NextResponse.json({ ok: true, result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Generation failed";
    console.error("[generate]", message);
    return NextResponse.json(
      {
        ok: false,
        error: "Generation is temporarily unavailable. Please try again in a moment.",
      },
      { status: 500 }
    );
  }
}

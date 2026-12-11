import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ivory Wild Listing Agent",
  description:
    "Turn a bouquet photo into a Shopify-ready listing in the Ivory Wild brand voice.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${cormorant.variable} ${inter.variable} font-sans antialiased`}>
        <header className="border-b border-forest/10">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-7 flex items-end justify-between gap-4">
            <div>
              <h1 className="font-serif text-3xl sm:text-4xl text-forest tracking-tight">
                Ivory Wild Listing Agent
              </h1>
              <p className="text-xs sm:text-sm text-forest/55 mt-1 tracking-wide">
                Prototype built by AccellionX
              </p>
            </div>
            <nav className="flex gap-4 text-sm text-forest/70">
              <Link href="/" className="hover:text-forest">
                Agent
              </Link>
              <Link href="/guide" className="hover:text-forest">
                Guide
              </Link>
            </nav>
          </div>
        </header>
        <main className="max-w-6xl mx-auto px-5 sm:px-8 py-10">{children}</main>
      </body>
    </html>
  );
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.shopify.com",
      },
      {
        protocol: "https",
        hostname: "ivorywildstudio.com",
      },
    ],
  },
  experimental: {
    // Include editable brand/pricing config + GUIDE in serverless bundles
    outputFileTracingIncludes: {
      "/api/generate": ["./config/**/*"],
      "/guide": ["./GUIDE.md"],
    },
  },
};

export default nextConfig;

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Prisma 7 client is Rust-free TS generated into src/generated —
  // bundled by Next, no external-package/tracing workarounds needed.
  images: {
    // Product images are local (/products/*.webp); uploads go to Vercel Blob.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=0, must-revalidate",
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;

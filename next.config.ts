import type { NextConfig } from "next";

// Thin same-origin proxy for browser API calls (see src/lib/api.ts). It only
// forwards /api/v1/* to the existing PajouhNama backend; it is not a new API.
const API_TARGET = (
  process.env.API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://localhost:8000/api/v1"
).replace(/\/$/, "");

const config: NextConfig = {
  devIndicators: false,
  experimental: { globalNotFound: true },
  async redirects() {
    return [{ source: "/", destination: "/fa", permanent: false }];
  },
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${API_TARGET}/:path*`,
      },
    ];
  },
};
export default config;

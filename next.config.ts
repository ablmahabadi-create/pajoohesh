import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  experimental: { globalNotFound: true },
  async redirects() {
    return [{ source: "/", destination: "/fa", permanent: false }];
  },
};
export default config;

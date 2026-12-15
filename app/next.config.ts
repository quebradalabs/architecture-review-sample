import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Studios upload drawings and PDFs through server actions.
    serverActions: { bodySizeLimit: "50mb" },
  },
};

export default nextConfig;

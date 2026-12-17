import type { NextConfig } from "next";

const config: NextConfig = {
  logging: { incomingRequests: false, serverFunctions: false },
  agentRules: false,
  devIndicators: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [
      {
        source: "/:lang(en|so)/i/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default config;

import type { NextConfig } from "next";

import { validateHostedConfig } from "./src/lib/hosted-config";

if (process.env.VERCEL === "1") validateHostedConfig(process.env);

const config: NextConfig = {
  poweredByHeader: false,
  logging: { incomingRequests: false, serverFunctions: false },
  agentRules: false,
  devIndicators: false,
  experimental: { agentUpgrade: false },
  async headers() {
    const revision = process.env.CASUUM_REVISION;
    if (revision && !/^[a-f0-9]{40}$/.test(revision)) throw new Error("Invalid release revision");
    return [
      {
        source: "/:path*",
        headers: [
          ...(revision ? [{ key: "X-Casuum-Revision", value: revision }] : []),
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
          },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/:lang(en|so)/i/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default config;

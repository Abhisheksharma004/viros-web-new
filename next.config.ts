import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  serverExternalPackages: ["exceljs", "unzipper"],
  turbopack: {
    resolveAlias: {
      "@aws-sdk/client-s3": "./src/lib/emptyModule.ts",
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const isProduction = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  output: "export",
  distDir: "dist",
  // Files named `*.dev.tsx` / `*.dev.ts` (ex. `page.dev.tsx`) are only
  // routable during development. This keeps `src/app/experiments` out of production builds.
  pageExtensions: isProduction ? ["tsx", "ts"] : ["dev.tsx", "dev.ts", "tsx", "ts"],
  // The dev server only serves its scripts and HMR to localhost, so pages
  // opened from a phone on the local network never hydrate without this.
  allowedDevOrigins: ["192.168.*.*"],
  // Out of the way of the homepage's theme switch, in the bottom-left.
  devIndicators: { position: "bottom-right" },
  sassOptions: {
    loadPaths: ["./src/style"],
  },
};

export default nextConfig;

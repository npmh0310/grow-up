import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The floating dev badge sat on top of the phone tab bar; errors still show.
  devIndicators: false,
  // Pages hold no data of their own (it is in the store), so a tab opened once stays ready instead of asking the server again.
  experimental: { staleTimes: { dynamic: 3600, static: 3600 } },
  // Names the offline cache; a new commit replaces it.
  env: { NEXT_PUBLIC_BUILD: process.env.VERCEL_GIT_COMMIT_SHA ?? "local" },
};

export default nextConfig;

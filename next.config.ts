import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The floating dev badge sat on top of the phone tab bar; errors still show.
  devIndicators: false,
  // Names the offline cache; a new commit replaces it.
  env: { NEXT_PUBLIC_BUILD: process.env.VERCEL_GIT_COMMIT_SHA ?? "local" },
};

export default nextConfig;

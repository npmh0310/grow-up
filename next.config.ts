import type { NextConfig } from "next";

// The sync code sits in localStorage, so a script that should not be here must have nowhere to send it.
// Inline scripts stay allowed: Next.js and the theme script need them, and the offline copy of a page cannot carry a fresh nonce.
const policy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

// Addresses from before; invitations already sent use them, and browsers carry the "#..." along.
const moved = { today: "hom-nay", year: "nam-nay", life: "100-dieu", review: "nhin-lai-tuan", recap: "tong-ket", friends: "ban-be" };

const nextConfig: NextConfig = {
  redirects: async () => [
    ...Object.entries(moved).map(([from, to]) => ({ source: `/preview/${from}/:id*`, destination: `/${to}/:id*`, permanent: true })),
    { source: "/preview/:rest*", destination: "/", permanent: true },
  ],
  headers: async () => [{
    source: "/:path*",
    headers: [
      { key: "Content-Security-Policy", value: policy },
      { key: "Referrer-Policy", value: "same-origin" },
      { key: "X-Content-Type-Options", value: "nosniff" },
    ],
  }],
  // The floating dev badge sat on top of the phone tab bar; errors still show.
  devIndicators: false,
  // Pages hold no data of their own (it is in the store), so a tab opened once stays ready instead of asking the server again.
  experimental: { staleTimes: { dynamic: 3600, static: 3600 } },
  // Names the offline cache; a new commit replaces it.
  env: { NEXT_PUBLIC_BUILD: process.env.VERCEL_GIT_COMMIT_SHA ?? "local" },
};

export default nextConfig;

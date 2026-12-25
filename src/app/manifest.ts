import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Grow Up",
    short_name: "Grow Up",
    description: "Quản lý mục tiêu và phát triển bản thân.",
    lang: "vi",
    start_url: "/",
    display: "standalone",
    background_color: "#05555c",
    theme_color: "#05555c",
    icons: [
      { src: "/brand/grow-up-icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/grow-up-icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

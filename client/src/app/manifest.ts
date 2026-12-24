import type { MetadataRoute } from "next";

/**
 * PWA manifest. This makes ElectionSetu installable to a phone's home screen
 * and gives it a standalone window. It is an installable web app — not a
 * native Android or iOS build, and it is not distributed through the stores.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ElectionSetu",
    short_name: "ElectionSetu",
    description:
      "Organize voter records, coordinate field workers and run election operations from one place.",
    id: "/dashboard",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#faf7f0",
    theme_color: "#1b2a4b",
    lang: "hi",
    dir: "ltr",
    categories: ["productivity", "business"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Voter Search", url: "/voters" },
      { name: "Creative Studio", url: "/studio" },
      { name: "Team", url: "/team" },
    ],
  };
}

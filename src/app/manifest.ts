import type { MetadataRoute } from "next";
import { basePath } from "@/lib/base-path";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Radikan",
    short_name: "Radikan",
    description: "Dix-sept kanji, lus par leurs pièces.",
    start_url: `${basePath}/`,
    scope: `${basePath}/`,
    id: `${basePath}/`,
    display: "standalone",
    background_color: "#f3efe6",
    theme_color: "#f3efe6",
    lang: "fr",
    icons: [
      { src: `${basePath}/icon-192.png`, sizes: "192x192", type: "image/png" },
      { src: `${basePath}/icon-512.png`, sizes: "512x512", type: "image/png", purpose: "any" },
      { src: `${basePath}/icon-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

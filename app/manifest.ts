import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BYD Wallet",
    short_name: "BYD Wallet",
    description: "Control de gastos, recargas y rendimiento para BYD King",
    start_url: "/",
    display: "standalone",
    background_color: "#080a0b",
    theme_color: "#080a0b",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/byd-wallet-v2-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/byd-wallet-v2-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}

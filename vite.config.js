import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// base "./" → funciona en GitHub Pages (subcarpeta) y en cualquier dominio.
// Salida "plana" (sin carpetas) para poder subirla a GitHub incluso desde el celular.
export default defineConfig({
  base: "./",
  build: {
    assetsInlineLimit: 120000,
    rollupOptions: { output: { entryFileNames: "app.js", chunkFileNames: "[name].js", assetFileNames: "[name][extname]" } },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg", "apple-touch-icon.png"],
      manifest: {
        name: "Fogo e Leña",
        short_name: "Fogo e Leña",
        description: "Garzones, cocina, bar, caja e inventario en un solo flujo.",
        lang: "es",
        start_url: "./",
        scope: "./",
        display: "standalone",
        background_color: "#181B1E",
        theme_color: "#181B1E",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
        shortcuts: [
          { name: "Mesas", url: "./#/mesas", icons: [{ src: "icon-192.png", sizes: "192x192" }] },
          { name: "Cocina", url: "./#/cocina", icons: [{ src: "icon-192.png", sizes: "192x192" }] },
        ],
      },
      workbox: { globPatterns: ["**/*.{js,css,html,svg,png,webmanifest}"], cleanupOutdatedCaches: true },
    }),
  ],
});

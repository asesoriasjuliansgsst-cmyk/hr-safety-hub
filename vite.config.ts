import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  // Rutas relativas: la app funciona en cualquier hosting (GitHub Pages, Netlify, Lovable...)
  base: "./",
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    // Convierte la web en una app instalable que funciona sin internet
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "icons/apple-touch-icon.png", "marca/avanza-prosst.png"],
      manifest: {
        name: "AVANZA PROSST · SG-SST, RRHH y PESV",
        short_name: "AVANZA PROSST",
        description: "Gestión de Seguridad y Salud en el Trabajo, Recursos Humanos y Plan Estratégico de Seguridad Vial",
        lang: "es-CO",
        start_url: "./",
        scope: "./",
        display: "standalone",
        background_color: "#0e1a2b",
        theme_color: "#0e1a2b",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: "index.html",
      },
    }),
  ].filter(Boolean),
  build: {
    // Librerías en archivos separados: se guardan en el equipo y no se vuelven a
    // descargar cuando solo cambia el código de la app
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (/[\\/](firebase|@firebase)[\\/]/.test(id)) return "firebase";
          if (/[\\/](recharts|d3-[a-z-]+|victory-vendor|recharts-scale|decimal\.js-light)[\\/]/.test(id)) return "graficas";
          if (/[\\/](react|react-dom|react-router|react-router-dom|scheduler|@remix-run)[\\/]/.test(id)) return "react";
          if (/[\\/](dexie|dexie-react-hooks)[\\/]/.test(id)) return "dexie";
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));

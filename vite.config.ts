import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { APP_CONFIG } from "./src/lib/appConfig";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const base = env.VITE_BASE_PATH?.trim() || "./";
  if (base !== "./" && (!/^\/(?:[a-zA-Z0-9._-]+\/)*$/.test(base) || base.split("/").some((part) => part === "." || part === ".."))) {
    throw new Error("VITE_BASE_PATH must be / or a path such as /your-repo/.");
  }
  return {
    base,
    build: { sourcemap: false },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: "autoUpdate",
        injectRegister: false,
        manifest: {
          name: APP_CONFIG.APP_NAME,
          short_name: APP_CONFIG.APP_SHORT_NAME,
          description: APP_CONFIG.APP_TAGLINE,
          start_url: "./",
          scope: "./",
          display: "standalone",
          theme_color: "#101714",
          background_color: "#101714",
          icons: [
            { src: "pwa-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
            { src: "pwa-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
            { src: "pwa-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          ],
        },
        workbox: { globPatterns: ["**/*.{js,css,html,png,webmanifest}"] },
      }),
    ],
  };
});

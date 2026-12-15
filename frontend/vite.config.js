import { fileURLToPath, URL } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import pageMetaPlugin from "./plugins/pageMetaPlugin.js";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");

  return {
    plugins: [react(), pageMetaPlugin()],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
    server: {
      port: 5173,
      // Phase 2: forward /api calls to the Node.js (Fastify) dev server
      // (in production the API is reverse-proxied on the same domain).
      proxy: {
        "/api": {
          target: env.VITE_API_PROXY_TARGET || "http://localhost:8000",
          changeOrigin: true,
        },
      },
    },
    build: {
      // Built for debugging, but not referenced from the bundles; the Docker image drops them, so
      // the readable source isn't published.
      sourcemap: "hidden",
    },
  };
});

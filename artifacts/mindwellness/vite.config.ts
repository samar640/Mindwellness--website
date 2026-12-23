import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

// Ensure port is a valid number
const port = Number(process.env.PORT) || 5173;
const basePath = process.env.BASE_PATH ?? "/";

// FIX: Use "localhost" instead of "127.0.0.1" to avoid the proxy 'split' crash.
// This is the most common cause of ERR_CONNECTION_REFUSED in Vite proxies.
const backendTarget = process.env.VITE_API_URL ?? "http://localhost:5002";

const proxyConfig = {
  "/api": {
    target: backendTarget,
    changeOrigin: true,
    secure: false,
    // Add ws: true if you plan to use WebSockets/Socket.io later
    ws: true, 
    configure: (proxy: any) => {
      proxy.on("error", (err: any) => {
        console.error("[Vite Proxy] Error:", err.message);
      });
      proxy.on("proxyReq", (proxyReq: any, req: any) => {
        // Log requests to help you debug connectivity
        console.log(`[Proxy] Request: ${req.method} ${req.url}`);
      });
    },
  },
};

export default defineConfig({
  base: basePath,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(projectRoot, "src"),
      // Simplified pathing for assets
      "@assets": path.resolve(projectRoot, "../../attached_assets"),
    },
  },
  server: {
    port,
    host: true, // Listens on all local IPs
    strictPort: true,
    proxy: proxyConfig,
  },
  preview: {
    port,
    host: true,
    proxy: proxyConfig,
  },
  // Ensure the build output is handled correctly
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: true
  }
});
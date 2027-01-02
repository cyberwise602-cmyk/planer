import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const path = (name) => fileURLToPath(new URL(name, import.meta.url));

export default defineConfig({
  root: path("."),
  publicDir: false,
  esbuild: { jsx: "automatic" },
  resolve: {
    alias: {
      "@/components/layout/AccessGate": path("offline.tsx"),
      "@/lib/access/client": path("offline.tsx"),
      "@": path("../src"),
      "next/link": path("navigation.tsx"),
      "next/navigation": path("navigation.tsx"),
    },
  },
  define: { "process.env": {}, "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    rollupOptions: {
      onwarn(warning, warn) {
        if (warning.code !== "MODULE_LEVEL_DIRECTIVE") warn(warning);
      },
    },
    outDir: path("../dist/android/web"),
    emptyOutDir: true,
    target: "chrome111",
  },
});

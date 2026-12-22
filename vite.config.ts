import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  base: "./",
  // The public site is built without public/, so no course file can slip into it (see scripts/site.mjs).
  publicDir: process.env.VITE_NO_COURSE ? false : "public",
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 900,
    // Plain names, so publishing again replaces files instead of piling them up.
    rolldownOptions: { output: { entryFileNames: "assets/app.js", chunkFileNames: "assets/[name].js", assetFileNames: "assets/[name][extname]" } },
  },
});

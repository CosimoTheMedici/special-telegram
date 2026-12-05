import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    //proxy: { "/api": "https://ubiquitous-octo-rotary-phone.onrender.com" },
    proxy: {
      "/api": {
        target: "https://ubiquitous-octo-rotary-phone.onrender.com",
        changeOrigin: true,
      },
    },
  },
  //http://localhost:4000
  build: { outDir: "dist" },
});

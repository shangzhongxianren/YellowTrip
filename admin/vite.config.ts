import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  optimizeDeps: {
    include: [
      "@yellow-trip/contract/schemas",
      "@yellow-trip/contract/permissions",
      "openapi-fetch",
    ],
  },
  build: {
    commonjsOptions: { include: [/contract[/\\]dist/, /node_modules/] },
  },
});

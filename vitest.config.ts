import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: [
      "packages/network-engine/tests/**/*.test.ts",
      "components/simulator/**/*.test.{ts,tsx}",
    ],
    reporters: ["default"],
  },
});

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["packages/network-engine/tests/**/*.test.ts"],
    reporters: ["default"],
  },
});

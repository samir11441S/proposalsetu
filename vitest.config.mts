import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": import.meta.dirname } },
  test: { include: ["tests/**/*.test.ts"], env: { APP_SECRET: "test-only-secret-not-used-anywhere-else" } },
});

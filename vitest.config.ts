import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/*.test.ts"],
    testTimeout: 30_000,
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/flat/airports-data.ts"],
      reporter: ["text-summary", "json-summary", "html"],
      thresholds: { lines: 54, branches: 44, functions: 47, statements: 53 },
    },
  },
});

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/*.test.ts"],
    testTimeout: 30_000,
    tags: [{ name: "timing", description: "A CPU-time budget: run alone and without coverage" }],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/flat/airports-data.ts"],
      reporter: ["text-summary", "json-summary", "html"],
      thresholds: { lines: 56, branches: 46, functions: 50, statements: 55 },
    },
  },
});

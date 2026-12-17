import path from "node:path";
import { defineConfig } from "vitest/config";

// Unit tests only. Browser tests live in tests/e2e and run with Playwright.
export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(__dirname, ".") },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
    // Locale is never forced in tests, whatever the developer's shell has.
    env: { FORCE_LOCALE: "", NEXT_PUBLIC_FORCE_LOCALE: "" },
  },
});

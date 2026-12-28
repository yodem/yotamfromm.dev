import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/unit/**/*.test.tsx"],
    environment: "node",
    // pglite-backed store tests are slow on a loaded or small CI runner; the 30 s default flaked them.
    testTimeout: 120000,
    hookTimeout: 120000,
    // Bare content fixtures have no tags.json; the registry is otherwise required (src/lib/items.ts). The tests that
    // prove a missing registry throws unset this explicitly.
    env: { ALLOW_MISSING_TAG_REGISTRY: "1" },
  },
});

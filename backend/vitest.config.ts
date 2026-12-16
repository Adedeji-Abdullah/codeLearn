import { defineConfig } from "vitest/config";

// Test runner config. Tests spin up an in-memory MongoDB, so give them time.
export default defineConfig({
  test: {
    environment: "node",
    setupFiles: ["./tests/setup-env.ts"],
    testTimeout: 60_000,
    hookTimeout: 120_000,
    fileParallelism: false,
  },
});

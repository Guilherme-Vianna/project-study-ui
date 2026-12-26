import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": path("./src"), "server-only": path("./tests/server-only.ts") } },
  test: {
    pool: "threads",
    projects: [
      { extends: true, test: { name: "unit", environment: "node", include: ["src/**/*.test.ts"] } },
      { extends: true, test: { name: "ui", environment: "jsdom", pool: "vmThreads", include: ["src/**/*.test.tsx"], setupFiles: ["./tests/setup.ts"] } },
      {
        extends: true,
        test: {
          name: "db",
          // Mocks live in the setup file and every test creates its own accounts, so files can share one module graph.
          isolate: false,
          environment: "node",
          include: ["tests/db/**/*.test.ts"],
          globalSetup: ["./tests/db/global-setup.ts"],
          setupFiles: ["./tests/db/setup.ts"],
        },
      },
    ],
  },
});

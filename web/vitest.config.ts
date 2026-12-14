import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Owner WP: P1-12 (created by P1-01).
// Projects (conventions.md, "Testing"):
//   unit        *.test.ts   next to the source, Node environment, no database
//   component   *.test.tsx  next to the component, jsdom + Testing Library (jest-dom matchers)
//   integration *.int.test.ts  MongoDB: one MongoMemoryReplSet per run (globalSetup, or
//               GROCY_TEST_MONGODB_URI), one database per test file. Helpers: tests/helpers
//               (seedFixture, setupFixtureDatabase, expectReadModelParity, expectTriggerParity).

const src = fileURLToPath(new URL("./src", import.meta.url));
// "server-only" throws outside the react-server condition; tests import server modules directly.
const serverOnlyStub = fileURLToPath(
  new URL("./node_modules/server-only/empty.js", import.meta.url),
);

// Inline projects extend this root config (Vitest 5), so plugins and aliases are declared once.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": src,
      "server-only": serverOnlyStub,
    },
  },
  test: {
    passWithNoTests: true,
    restoreMocks: true,
    env: { TZ: "UTC" },
    projects: [
      {
        test: {
          name: "unit",
          environment: "node",
          include: [
            "src/**/*.test.ts",
            "scripts/**/*.test.ts",
            "tests/helpers/**/*.test.ts",
            "tests/security/**/*.test.ts",
            "*.test.ts",
          ],
          exclude: ["**/*.int.test.ts", "**/node_modules/**"],
        },
      },
      {
        test: {
          name: "component",
          environment: "jsdom",
          include: ["src/**/*.test.tsx"],
          setupFiles: ["./tests/helpers/vitest/jest-dom.ts"],
        },
      },
      {
        test: {
          name: "integration",
          environment: "node",
          include: [
            "src/**/*.int.test.ts",
            "scripts/**/*.int.test.ts",
            "tests/helpers/**/*.int.test.ts",
            "tests/security/**/*.int.test.ts",
          ],
          globalSetup: ["./tests/helpers/vitest/global-setup.ts"],
          setupFiles: ["./tests/helpers/vitest/integration-setup.ts"],
          testTimeout: 60_000,
          hookTimeout: 120_000,
        },
      },
    ],
  },
});

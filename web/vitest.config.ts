import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Created by P1-01, owned by P1-12 afterwards (fixture seeding, MongoMemoryReplSet setup, parity helpers).
// Projects (conventions.md, "Testing"):
//   unit        *.test.ts   next to the source, Node environment
//   component   *.test.tsx  next to the component, jsdom + Testing Library
//   integration *.int.test.ts  MongoDB (MongoMemoryReplSet, wired up by P1-12)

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
          include: ["src/**/*.test.ts", "scripts/**/*.test.ts", "*.test.ts"],
          exclude: ["**/*.int.test.ts", "**/node_modules/**"],
        },
      },
      {
        test: {
          name: "component",
          environment: "jsdom",
          include: ["src/**/*.test.tsx"],
        },
      },
      {
        test: {
          name: "integration",
          environment: "node",
          include: ["src/**/*.int.test.ts", "scripts/**/*.int.test.ts"],
          testTimeout: 60_000,
          hookTimeout: 120_000,
        },
      },
    ],
  },
});

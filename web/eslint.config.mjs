// ESLint flat config for the Grocy web app (P1-01).
// Architectural rules from migration-plan/architecture/conventions.md are enforced here.
import path from "node:path";

import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const ROOT = import.meta.dirname;
const SERVER_DIR = path.join(ROOT, "src", "server");

const TS_FILES = ["**/*.{ts,tsx,mts,cts}"];
const TEST_FILES = ["**/*.test.{ts,tsx}", "**/*.int.test.ts", "tests/**"];

/** Libraries rejected by the plan (reference/dependencies.md, "Not to be used"). */
const BANNED_LIBRARIES = [
  { name: "next-auth", message: "Custom auth is used instead (ADR-007)." },
  { name: "@auth/core", message: "Custom auth is used instead (ADR-007)." },
  { name: "i18next", message: "gettext .po catalogues are used instead (ADR-008)." },
  { name: "next-intl", message: "gettext .po catalogues are used instead (ADR-008)." },
  { name: "moment", message: "Use date-fns (ADR-005)." },
  { name: "jquery", message: "Not used in the new app (ADR-005)." },
  { name: "bootstrap", message: "Use Tailwind CSS + shadcn/ui (ADR-005)." },
  { name: "@prisma/client", message: "MongoDB + Mongoose only (ADR-002)." },
  { name: "drizzle-orm", message: "MongoDB + Mongoose only (ADR-002)." },
  { name: "typeorm", message: "MongoDB + Mongoose only (ADR-002)." },
];

/** Database drivers: only the data layer, read models and hooks talk to them directly. */
const DB_DRIVER_PATHS = [
  {
    name: "mongoose",
    message:
      "Only src/server/db/**, src/server/readmodels/** and src/server/hooks/** may use Mongoose. Go through @/server/db/repository.",
    allowTypeImports: true,
  },
  {
    name: "mongodb",
    message:
      "Only src/server/db/**, src/server/readmodels/** and src/server/hooks/** may use the MongoDB driver. Go through @/server/db/repository.",
    allowTypeImports: true,
  },
];

const MODEL_PATTERNS = [
  {
    group: ["@/server/db/models", "@/server/db/models/*", "**/db/models", "**/db/models/*"],
    message:
      "Models may only be imported inside src/server/db/**, src/server/readmodels/** and src/server/hooks/**. Use @/server/db/repository.",
  },
];

/** Server code logs through @/server/log (pino), never the console. */
const SERVER_RESTRICTED_SYNTAX = [
  {
    selector: "MemberExpression[object.name='console']",
    message: "Server code logs through @/server/log, not the console (conventions.md).",
  },
];

/** Time comes from the injectable clock so oracle parity tests are deterministic. */
const CLOCK_RESTRICTED_SYNTAX = [
  {
    selector: "NewExpression[callee.name='Date'][arguments.length=0]",
    message: "Use clock.now() from @/server/clock instead of new Date() (conventions.md).",
  },
  {
    selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
    message: "Use clock from @/server/clock instead of Date.now() (conventions.md).",
  },
];

/** @param {{ restrictDb: boolean }} options */
function restrictedImports({ restrictDb }) {
  return [
    "error",
    {
      paths: [...BANNED_LIBRARIES, ...(restrictDb ? DB_DRIVER_PATHS : [])],
      patterns: restrictDb ? MODEL_PATTERNS : [],
    },
  ];
}

// ---------------------------------------------------------------------------
// Local rules
// ---------------------------------------------------------------------------

/** @param {import("estree").Program} program */
function hasDirective(program, directive) {
  for (const node of program.body) {
    if (node.type !== "ExpressionStatement" || typeof node.directive !== "string") {
      return false;
    }
    if (node.directive === directive) {
      return true;
    }
  }
  return false;
}

function isServerSpecifier(source, filename) {
  if (source === "server-only" || source === "@/server" || source.startsWith("@/server/")) {
    return true;
  }
  if (source.startsWith(".")) {
    const resolved = path.resolve(path.dirname(filename), source);
    return resolved === SERVER_DIR || resolved.startsWith(SERVER_DIR + path.sep);
  }
  return false;
}

/** @type {import("eslint").Rule.RuleModule} */
const noServerImportInClient = {
  meta: {
    type: "problem",
    docs: {
      description:
        'Client components ("use client") and isomorphic code must not import server-only modules.',
    },
    messages: {
      forbidden:
        '"{{source}}" is server-only and cannot be imported from client or isomorphic code. Type-only imports are allowed.',
    },
    schema: [
      { type: "object", properties: { always: { type: "boolean" } }, additionalProperties: false },
    ],
  },
  create(context) {
    const always = context.options[0]?.always === true;
    if (!always && !hasDirective(context.sourceCode.ast, "use client")) {
      return {};
    }
    const check = (node, source, typeOnly) => {
      if (typeOnly || typeof source !== "string") {
        return;
      }
      if (isServerSpecifier(source, context.filename)) {
        context.report({ node, messageId: "forbidden", data: { source } });
      }
    };
    return {
      ImportDeclaration(node) {
        const typeOnly =
          node.importKind === "type" ||
          (node.specifiers.length > 0 && node.specifiers.every((s) => s.importKind === "type"));
        check(node, node.source.value, typeOnly);
      },
      ExportNamedDeclaration(node) {
        if (node.source) {
          check(node, node.source.value, node.exportKind === "type");
        }
      },
      ExportAllDeclaration(node) {
        check(node, node.source.value, node.exportKind === "type");
      },
      ImportExpression(node) {
        if (node.source.type === "Literal") {
          check(node, node.source.value, false);
        }
      },
    };
  },
};

/** @type {import("eslint").Rule.RuleModule} */
const requireServerOnly = {
  meta: {
    type: "problem",
    fixable: "code",
    docs: { description: 'Every module under src/server/** starts with import "server-only".' },
    messages: {
      missing: 'Server modules must start with `import "server-only";` (conventions.md).',
    },
    schema: [],
  },
  create(context) {
    return {
      Program(program) {
        const first = program.body.find(
          (node) => !(node.type === "ExpressionStatement" && typeof node.directive === "string"),
        );
        const ok =
          first?.type === "ImportDeclaration" &&
          first.source.value === "server-only" &&
          first.specifiers.length === 0;
        if (!ok) {
          context.report({
            node: first ?? program,
            messageId: "missing",
            fix: (fixer) =>
              first
                ? fixer.insertTextBefore(first, 'import "server-only";\n\n')
                : fixer.insertTextAfterRange([0, 0], 'import "server-only";\n'),
          });
        }
      },
    };
  },
};

const grocyPlugin = {
  meta: { name: "eslint-plugin-grocy-local" },
  rules: {
    "no-server-import-in-client": noServerImportInClient,
    "require-server-only": requireServerOnly,
  },
};

// ---------------------------------------------------------------------------

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "next-env.d.ts",
    "src/generated/**",
    "src/components/ui/**", // shadcn/ui copies, never edited by hand (PROTOCOL section 6)
  ]),
  {
    name: "grocy/base",
    files: TS_FILES,
    plugins: { grocy: grocyPlugin },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      "no-console": ["error", { allow: ["warn", "error"] }],
      "import/no-default-export": "error",
      "no-restricted-imports": "off",
      "@typescript-eslint/no-restricted-imports": restrictedImports({ restrictDb: true }),
      "grocy/no-server-import-in-client": "error",
    },
  },
  {
    name: "grocy/db-access-allowed",
    files: [
      "src/server/db/**",
      "src/server/readmodels/**",
      "src/server/hooks/**",
      "tests/**",
      "scripts/**",
    ],
    rules: {
      "@typescript-eslint/no-restricted-imports": restrictedImports({ restrictDb: false }),
    },
  },
  {
    name: "grocy/isomorphic-code",
    files: ["src/lib/**", "src/client/**", "src/i18n/**"],
    rules: {
      "grocy/no-server-import-in-client": ["error", { always: true }],
    },
  },
  {
    name: "grocy/server-code",
    files: ["src/server/**/*.{ts,tsx}"],
    ignores: [...TEST_FILES, "**/*.d.ts"],
    rules: {
      "grocy/require-server-only": "error",
      "no-restricted-syntax": ["error", ...SERVER_RESTRICTED_SYNTAX, ...CLOCK_RESTRICTED_SYNTAX],
    },
  },
  {
    // The clock module is the one place that reads the real time.
    name: "grocy/server-clock-module",
    files: ["src/server/clock.ts", "src/server/clock/**/*.ts"],
    ignores: TEST_FILES,
    rules: {
      "no-restricted-syntax": ["error", ...SERVER_RESTRICTED_SYNTAX],
    },
  },
  {
    name: "grocy/next-default-exports",
    files: [
      "src/app/**/{page,layout,template,default,loading,error,global-error,not-found,forbidden,unauthorized}.tsx",
      "src/app/**/{opengraph-image,twitter-image,icon,apple-icon,sitemap,robots,manifest}.{ts,tsx}",
      "*.config.{ts,mts,mjs,js}",
      "src/proxy.ts",
    ],
    rules: {
      "import/no-default-export": "off",
    },
  },
  {
    name: "grocy/tooling",
    files: ["scripts/**", "*.config.{ts,mts,mjs,js}"],
    rules: {
      "no-console": "off",
    },
  },
  {
    // Playwright specs are not React: `useFixture` / `useLogin` (tests/helpers/playwright.ts) follow
    // Playwright's `test.use` naming, not the rules of hooks (P5-01).
    name: "grocy/e2e",
    files: ["tests/e2e/**", "tests/helpers/playwright.ts"],
    rules: {
      "react-hooks/rules-of-hooks": "off",
    },
  },
  prettier,
]);

export default eslintConfig;

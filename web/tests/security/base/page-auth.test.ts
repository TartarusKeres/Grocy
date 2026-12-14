// Owner WP: P8-04a
/**
 * Security smoke check of the UI routes (P8-04a), static: every page and non-API route handler
 * authenticates by itself. A check in `(app)/layout.tsx` alone is not enough, because Next.js
 * does not re-run shared layouts when the client navigates (partial rendering), so a page that
 * loads data must resolve its own session (`getPageRequestContext` / `requirePagePermission`,
 * cached per request). Pages that render no server data, stubs and dropped pages are listed.
 * Also: the only Server Action is the login action, and the user admin loaders keep the legacy
 * `User::CheckPermission` checks (UsersController).
 */
import { describe, expect, it } from "vitest";

const PAGES = import.meta.glob<string>("../../../src/app/**/{page.tsx,route.ts}", {
  query: "?raw",
  import: "default",
  eager: true,
});
const SOURCES = import.meta.glob<string>("../../../src/**/*.{ts,tsx}", {
  query: "?raw",
  import: "default",
  eager: true,
});
const APP = "../../../src/app/";
const rel = (key: string) => key.replace(APP, "");

const AUTHENTICATES = /\b(getPageRequestContext|requirePagePermission)\(/;
const INACTIVE = /Stub created by P1-02|Dropped by ADR-011/;

/** Files that need no session, with the reason. */
const PUBLIC: Record<string, string> = {
  "page.tsx": "root: redirects to the configured start page (or /login)",
  "(public)/login/page.tsx": "login page",
  "logout/route.ts": "deletes only the request's own session tokens",
  "(dev)/ui-gallery/page.tsx": "sample data only; 404 in production builds (uiGalleryEnabled)",
};

/** Pages that render no server data: their client components call the authenticated API. */
const NO_SERVER_DATA: Record<string, string> = {
  "(app)/choressettings/page.tsx": "client form over /api/user/settings",
  "(app)/usersettings/page.tsx": "client form over /api/user/settings",
  "(app)/barcodescannertesting/page.tsx": "camera test page, no data",
};

/** Pages that authenticate through a loader; checked below. */
const VIA_LOADER: Record<string, RegExp> = {
  "(app)/users/page.tsx": /loadUsersList\(/,
  "(app)/user/[userId]/page.tsx": /loadUserForm\(/,
  "(app)/user/[userId]/permissions/page.tsx": /loadUserPermissions\(/,
  "(app)/user/[userId]/sessions/page.tsx": /loadUserSessions\(/,
};

const files = Object.entries(PAGES).filter(([key]) => !key.startsWith(`${APP}api/`));

describe("UI route authentication", () => {
  it("finds the app's pages", () => {
    expect(files.length).toBeGreaterThan(60);
  });

  it.each(files.map(([key, source]) => [rel(key), source] as const))(
    "%s authenticates (or is listed)",
    (file, source) => {
      if (file in PUBLIC || file in NO_SERVER_DATA || INACTIVE.test(source)) return;
      if (file in VIA_LOADER) {
        expect(source).toMatch(VIA_LOADER[file]!);
        return;
      }
      expect(
        source,
        `${file} must call getPageRequestContext() or requirePagePermission()`,
      ).toMatch(AUTHENTICATES);
    },
  );

  it("keeps the listed exceptions current", () => {
    const keys = new Set(files.map(([key]) => rel(key)));
    const stale = [
      ...Object.keys(PUBLIC),
      ...Object.keys(NO_SERVER_DATA),
      ...Object.keys(VIA_LOADER),
    ].filter((file) => !keys.has(file));
    expect(stale).toEqual([]);
    for (const file of Object.keys(NO_SERVER_DATA)) {
      // No loader, no server module: only a client component and metadata.
      expect(PAGES[`${APP}${file}`]).not.toMatch(/@\/server\/|from "@\/features\/[^"]*loaders"/);
    }
  });

  it("authenticates in the (app) layout too", () => {
    expect(PAGES[`${APP}(app)/layout.tsx`] ?? SOURCES[`${APP}(app)/layout.tsx`]).toMatch(
      AUTHENTICATES,
    );
  });

  it("keeps the user admin permission checks of UsersController", () => {
    const loaders = SOURCES["../../../src/features/users/loaders.ts"]!;
    expect(loaders).toMatch(/requirePagePermission\(PERMISSION\.USERS_READ\)/);
    expect(loaders).toMatch(/PERMISSION\.USERS_CREATE/);
    expect(loaders).toMatch(/PERMISSION\.USERS_EDIT_SELF/);
    expect(loaders).toMatch(/PERMISSION\.USERS_EDIT\b/);
  });

  it("has no Server Action besides the login action", () => {
    const actions = Object.entries(SOURCES)
      .filter(([key]) => !/\.test\.tsx?$/.test(key))
      .filter(([, source]) => /^\s*["']use server["']/m.test(source))
      .map(([key]) => key.replace("../../../src/", ""));
    expect(actions).toEqual(["features/system/login-action.ts"]);
  });
});

// Owner WP: P1-13
/**
 * The app navigation: port of the sidebar, the settings menu and the user menu of
 * `views/layout/default.blade.php`, plus `SystemController::GetEntryPageRelative`.
 *
 * Pure and isomorphic: the (app) layout builds it on the server from feature flags and permissions
 * and passes the plain result to the client sidebar. Icons are names, mapped to lucide icons in
 * `nav-icons.tsx`, because components cannot cross the server/client boundary.
 *
 * ADR-011: batteries, tasks, equipment, calendar, userfields, user entities, API keys and the REST
 * API browser are never shown, whatever the flags say.
 */
import type { FeatureFlag } from "@/server/contracts/config";
import type { PermissionName } from "@/server/contracts/permissions";

/** Icon names used by the navigation (see `nav-icons.tsx`). */
export type NavIconName =
  | "stock"
  | "stockentries"
  | "stockjournal"
  | "shoppinglist"
  | "recipes"
  | "mealplan"
  | "chores"
  | "purchase"
  | "consume"
  | "transfer"
  | "inventory"
  | "choretracking"
  | "masterdata"
  | "usersettings"
  | "users"
  | "barcode"
  | "about"
  | "logout"
  | "password";

export interface NavLink {
  readonly label: string;
  /** App-relative path (without the base path). */
  readonly href: string;
  readonly icon?: NavIconName;
  /** Other paths that mark this link as active (detail and edit pages). */
  readonly match?: readonly string[];
}

/** A sidebar group; legacy separates groups with a divider. */
export interface NavSection {
  readonly id: "stock" | "household" | "track" | "masterdata";
  readonly label: string;
  readonly items: readonly NavLink[];
}

export interface NavigationInput {
  readonly flags: Readonly<Partial<Record<FeatureFlag, boolean>>>;
  readonly permissions: ReadonlySet<PermissionName> | readonly PermissionName[];
}

export interface Navigation {
  readonly sections: readonly NavSection[];
  /** The "Manage master data" sub-menu (legacy: collapsible sidebar entry). */
  readonly masterData: NavLink & { readonly children: readonly NavLink[] };
  /** The wrench "Settings" menu of the top bar, in groups separated by dividers. */
  readonly settings: readonly (readonly NavLink[])[];
}

/** The booking permissions of the quick scan page's modes (ADD-001). */
export const SCAN_PERMISSIONS: readonly PermissionName[] = [
  "STOCK_PURCHASE",
  "STOCK_CONSUME",
  "STOCK_TRANSFER",
  "STOCK_INVENTORY",
];

function has(input: NavigationInput, permission: PermissionName): boolean {
  const p = input.permissions;
  return p instanceof Set
    ? p.has(permission)
    : (p as readonly PermissionName[]).includes(permission);
}

function flag(input: NavigationInput, name: FeatureFlag): boolean {
  return input.flags[name] === true;
}

/** Builds the sidebar sections, the master-data menu and the settings menu. */
export function buildNavigation(input: NavigationInput): Navigation {
  const sections: NavSection[] = [];
  const stock = flag(input, "STOCK");

  // Legacy: Stock overview and Shopping list carry no permission class; Recipes/Meal plan do.
  const stockItems: NavLink[] = [];
  // ADD-001: the quick scan page (no legacy equivalent), first in Stock, for any booking permission.
  if (stock && SCAN_PERMISSIONS.some((p) => has(input, p))) {
    stockItems.push({ label: "Scan", href: "/scan", icon: "barcode" });
  }
  if (stock) {
    stockItems.push({ label: "Stock overview", href: "/stockoverview", icon: "stock" });
    // ADD-002: no legacy sidebar entries; added so the stock pages are easy to find.
    stockItems.push(
      {
        label: "Stock entries",
        href: "/stockentries",
        icon: "stockentries",
        match: ["/stockentry"],
      },
      { label: "Stock journal", href: "/stockjournal", icon: "stockjournal" },
    );
  }
  if (flag(input, "SHOPPINGLIST")) {
    stockItems.push({ label: "Shopping list", href: "/shoppinglist", icon: "shoppinglist" });
  }
  if (flag(input, "RECIPES") && has(input, "RECIPES")) {
    stockItems.push({ label: "Recipes", href: "/recipes", icon: "recipes", match: ["/recipe"] });
  }
  if (flag(input, "RECIPES_MEALPLAN") && has(input, "RECIPES_MEALPLAN")) {
    stockItems.push({ label: "Meal plan", href: "/mealplan", icon: "mealplan" });
  }
  if (stockItems.length > 0) {
    sections.push({ id: "stock", label: "Stock", items: stockItems });
  }

  // Household: tasks, batteries, equipment and calendar are dropped (ADR-011).
  if (flag(input, "CHORES")) {
    sections.push({
      id: "household",
      label: "Household",
      items: [{ label: "Chores overview", href: "/choresoverview", icon: "chores" }],
    });
  }

  const track: NavLink[] = [];
  if (stock) {
    if (has(input, "STOCK_PURCHASE")) {
      track.push({ label: "Purchase", href: "/purchase", icon: "purchase" });
    }
    if (has(input, "STOCK_CONSUME")) {
      track.push({ label: "Consume", href: "/consume", icon: "consume" });
    }
    if (flag(input, "STOCK_LOCATION_TRACKING") && has(input, "STOCK_TRANSFER")) {
      track.push({ label: "Transfer", href: "/transfer", icon: "transfer" });
    }
    if (has(input, "STOCK_INVENTORY")) {
      track.push({ label: "Inventory", href: "/inventory", icon: "inventory" });
    }
  }
  if (flag(input, "CHORES") && has(input, "CHORE_TRACK_EXECUTION")) {
    track.push({ label: "Chore tracking", href: "/choretracking", icon: "choretracking" });
  }
  if (track.length > 0) {
    sections.push({ id: "track", label: "Track and record", items: track });
  }

  // Manage master data: always shown (legacy has no permission class on it).
  const masterChildren: NavLink[] = [{ label: "Products", href: "/products", match: ["/product"] }];
  if (stock && flag(input, "STOCK_LOCATION_TRACKING")) {
    masterChildren.push({ label: "Locations", href: "/locations", match: ["/location"] });
  }
  if (stock && flag(input, "STOCK_PRICE_TRACKING")) {
    masterChildren.push({
      label: "Stores",
      href: "/shoppinglocations",
      match: ["/shoppinglocation"],
    });
  }
  masterChildren.push(
    {
      label: "Quantity units",
      href: "/quantityunits",
      match: ["/quantityunit", "/quantityunitconversion"],
    },
    { label: "Product groups", href: "/productgroups", match: ["/productgroup"] },
  );
  if (flag(input, "CHORES")) {
    masterChildren.push({ label: "Chores", href: "/chores", match: ["/chore"] });
  }

  const settings: NavLink[][] = [];
  const featureSettings: NavLink[] = [
    { label: "Stock settings", href: "/stocksettings", icon: "stock" },
  ];
  if (flag(input, "SHOPPINGLIST") && has(input, "SHOPPINGLIST")) {
    featureSettings.push({
      label: "Shopping list settings",
      href: "/shoppinglistsettings",
      icon: "shoppinglist",
    });
  }
  if (flag(input, "RECIPES") && has(input, "RECIPES")) {
    featureSettings.push({ label: "Recipes settings", href: "/recipessettings", icon: "recipes" });
  }
  if (flag(input, "CHORES") && has(input, "CHORES")) {
    featureSettings.push({ label: "Chores settings", href: "/choressettings", icon: "chores" });
  }
  settings.push(featureSettings);

  const userGroup: NavLink[] = [
    { label: "User settings", href: "/usersettings", icon: "usersettings" },
  ];
  if (has(input, "USERS_READ")) {
    userGroup.push({ label: "Manage users", href: "/users", icon: "users", match: ["/user"] });
  }
  settings.push(userGroup);
  // Manage API keys and REST API browser: dropped (ADR-011).
  settings.push([
    { label: "Barcode scanner testing", href: "/barcodescannertesting", icon: "barcode" },
  ]);
  settings.push([{ label: "About Grocy", href: "/about", icon: "about" }]);

  return {
    sections,
    masterData: {
      label: "Manage master data",
      href: "/products",
      icon: "masterdata",
      children: masterChildren,
    },
    settings,
  };
}

/**
 * Whether `link` is the current page. Exact match on `href` or one of `match`, or a sub-path
 * (`/product/5` matches `/product`), like legacy's per-view `active-page` class.
 */
export function isActiveLink(link: NavLink, pathname: string): boolean {
  const path = pathname.replace(/\/+$/, "") || "/";
  return [link.href, ...(link.match ?? [])].some(
    (candidate) => path === candidate || path.startsWith(`${candidate}/`),
  );
}

/** Port of `SystemController::GetEntryPageRelative` (ADR-011: dropped entry pages fall to `/about`). */
export function entryPagePath(
  entryPage: string | undefined,
  flags: Readonly<Partial<Record<FeatureFlag, boolean>>>,
): string {
  const page = entryPage ?? "stock";
  const on = (name: FeatureFlag) => flags[name] === true;
  if (page === "stock" && on("STOCK")) return "/stockoverview";
  if (page === "shoppinglist" && on("SHOPPINGLIST")) return "/shoppinglist";
  if (page === "recipes" && on("RECIPES")) return "/recipes";
  if (page === "chores" && on("CHORES")) return "/choresoverview";
  if (page === "mealplan" && on("RECIPES_MEALPLAN")) return "/mealplan";
  return "/about";
}

/** The user menu of the top bar (legacy: shown unless embedded install or `DISABLE_AUTH`). */
export function buildUserMenu(options: {
  readonly userId: number;
  readonly externallyManagedAuth: boolean;
}): readonly NavLink[] {
  return [
    { label: "Logout", href: "/logout", icon: "logout" },
    options.externallyManagedAuth
      ? { label: "Edit user", href: `/user/${options.userId}`, icon: "password" }
      : {
          label: "Change password",
          href: `/user/${options.userId}?changepw=true`,
          icon: "password",
        },
  ];
}

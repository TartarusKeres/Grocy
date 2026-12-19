import { describe, expect, it } from "vitest";

import { PERMISSION, type PermissionName } from "@/server/contracts/permissions";

import { buildNavigation, buildUserMenu, entryPagePath, isActiveLink } from "./navigation";

const ALL = Object.values(PERMISSION) as PermissionName[];
const ALL_ON = {
  STOCK: true,
  SHOPPINGLIST: true,
  RECIPES: true,
  RECIPES_MEALPLAN: true,
  CHORES: true,
  TASKS: true,
  BATTERIES: true,
  EQUIPMENT: true,
  CALENDAR: true,
  STOCK_LOCATION_TRACKING: true,
  STOCK_PRICE_TRACKING: true,
} as const;

const hrefs = (nav: ReturnType<typeof buildNavigation>) => [
  ...nav.sections.flatMap((s) => s.items.map((i) => i.href)),
  ...nav.masterData.children.map((i) => i.href),
  ...nav.settings.flat().map((i) => i.href),
];

describe("buildNavigation", () => {
  it("mirrors the legacy sidebar order with every feature on", () => {
    const nav = buildNavigation({ flags: ALL_ON, permissions: ALL });
    expect(nav.sections.map((s) => [s.id, s.items.map((i) => i.label)])).toEqual([
      [
        "stock",
        [
          "Scan",
          "Stock overview",
          "Stock entries",
          "Stock journal",
          "Shopping list",
          "Recipes",
          "Meal plan",
        ],
      ],
      ["household", ["Chores overview"]],
      ["track", ["Purchase", "Consume", "Transfer", "Inventory", "Chore tracking"]],
    ]);
    expect(nav.masterData.children.map((i) => i.label)).toEqual([
      "Products",
      "Locations",
      "Stores",
      "Quantity units",
      "Product groups",
      "Chores",
    ]);
    expect(nav.settings.map((g) => g.map((i) => i.label))).toEqual([
      ["Stock settings", "Shopping list settings", "Recipes settings", "Chores settings"],
      ["User settings", "Manage users"],
      ["Barcode scanner testing"],
      ["About Grocy"],
    ]);
  });

  it("never shows features dropped by ADR-011, even when their flags are on", () => {
    const all = hrefs(buildNavigation({ flags: ALL_ON, permissions: ALL })).join(" ");
    for (const dropped of [
      "/tasks",
      "/batteries",
      "/equipment",
      "/calendar",
      "/userfields",
      "/userentities",
      "/userobjects",
      "/manageapikeys",
      "/api",
      "/taskcategories",
    ]) {
      expect(all).not.toMatch(new RegExp(`${dropped}(\\s|$)`));
    }
  });

  it("hides disabled features", () => {
    const nav = buildNavigation({ flags: { STOCK: true }, permissions: ALL });
    expect(hrefs(nav)).toEqual([
      "/scan",
      "/stockoverview",
      "/stockentries",
      "/stockjournal",
      "/purchase",
      "/consume",
      "/inventory",
      "/products",
      "/quantityunits",
      "/productgroups",
      "/stocksettings",
      "/usersettings",
      "/users",
      "/barcodescannertesting",
      "/about",
    ]);
  });

  it("hides entries the user lacks the permission for", () => {
    const nav = buildNavigation({ flags: ALL_ON, permissions: ["STOCK_CONSUME"] });
    expect(nav.sections.map((s) => s.items.map((i) => i.href))).toEqual([
      ["/scan", "/stockoverview", "/stockentries", "/stockjournal", "/shoppinglist"],
      ["/choresoverview"],
      ["/consume"],
    ]);
    expect(nav.settings[1]?.map((i) => i.href)).toEqual(["/usersettings"]);
  });

  it("shows Scan (ADD-001) only with one of the four booking permissions", () => {
    const stockHrefs = (permissions: PermissionName[]) =>
      buildNavigation({ flags: ALL_ON, permissions }).sections[0]?.items.map((i) => i.href);
    expect(stockHrefs(["STOCK_INVENTORY"])?.[0]).toBe("/scan");
    expect(stockHrefs(["RECIPES"])).not.toContain("/scan");
    expect(
      buildNavigation({ flags: { STOCK: false }, permissions: ALL }).sections.flatMap((s) =>
        s.items.map((i) => i.href),
      ),
    ).not.toContain("/scan");
  });

  it("lists Stock entries and Stock journal under Stock (ADD-002), only with the stock feature", () => {
    const labels = (flags: Record<string, boolean>) =>
      buildNavigation({ flags, permissions: ALL }).sections.flatMap((s) =>
        s.items.map((i) => i.label),
      );
    expect(labels({ STOCK: true })).toEqual(
      expect.arrayContaining(["Stock entries", "Stock journal"]),
    );
    expect(labels({ STOCK: false, SHOPPINGLIST: true })).not.toContain("Stock journal");
  });
});

describe("isActiveLink", () => {
  const products = { label: "Products", href: "/products", match: ["/product"] };
  it.each([
    ["/products", true],
    ["/products/", true],
    ["/product/5", true],
    ["/product/new", true],
    ["/productgroups", false],
    ["/productbarcodes", false],
  ])("%s → %s", (path, expected) => {
    expect(isActiveLink(products, path)).toBe(expected);
  });

  it("marks Stock journal on the summary and Stock entries on a stock entry edit", () => {
    const stock = buildNavigation({ flags: { STOCK: true }, permissions: ALL }).sections[0]!.items;
    const entries = stock.find((i) => i.href === "/stockentries")!;
    const journal = stock.find((i) => i.href === "/stockjournal")!;
    expect(isActiveLink(journal, "/stockjournal/summary")).toBe(true);
    expect(isActiveLink(entries, "/stockentry/12")).toBe(true);
    expect(isActiveLink(entries, "/stockjournal")).toBe(false);
  });
});

describe("entryPagePath (SystemController::GetEntryPageRelative)", () => {
  it.each([
    ["stock", { STOCK: true }, "/stockoverview"],
    [undefined, { STOCK: true }, "/stockoverview"],
    ["shoppinglist", { SHOPPINGLIST: true }, "/shoppinglist"],
    ["recipes", { RECIPES: true }, "/recipes"],
    ["chores", { CHORES: true }, "/choresoverview"],
    ["mealplan", { RECIPES_MEALPLAN: true }, "/mealplan"],
    ["stock", { STOCK: false }, "/about"],
    ["batteries", { BATTERIES: true }, "/about"],
  ] as const)("%s → %s", (page, flags, expected) => {
    expect(entryPagePath(page, flags)).toBe(expected);
  });
});

describe("buildUserMenu", () => {
  it("offers Change password, or Edit user with externally managed auth", () => {
    expect(buildUserMenu({ userId: 3, externallyManagedAuth: false }).map((l) => l.href)).toEqual([
      "/logout",
      "/user/3?changepw=true",
    ]);
    expect(buildUserMenu({ userId: 3, externallyManagedAuth: true })[1]?.label).toBe("Edit user");
  });
});

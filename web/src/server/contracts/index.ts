import "server-only";

/**
 * Shared contracts (P1-02). **Frozen after GATE-1**: any change needs an accepted ADR and a FIX WP
 * (PROTOCOL section 8.5).
 *
 * | Module | Contents | Implemented by |
 * |---|---|---|
 * | `request-context` | `RequestContext`, `RequestUser`, AsyncLocalStorage helpers | P1-08, P1-09 |
 * | `config` | `GrocySettings`, `Config`, `FeatureFlag`, `GrocyMode` | P1-03 |
 * | `clock` | `Clock` | P1-03 |
 * | `errors` | `GrocyError` hierarchy | everyone |
 * | `permissions` | `PERMISSION`, `PermissionName`, `PERMISSION_HIERARCHY` | P1-09 |
 * | `query` | `QueryAst`, `RowFilter`, `SortSpec`, `FindOptions` | P1-07, P1-04 |
 * | `legacy-schema` | generated table/view/trigger metadata and row types | (generated) |
 * | `repository` | `Repository`, `LegacyModel`, `InsertValues` | P1-04, P1-05, P1-06 |
 * | `read-model` | `ReadModel` | Phase 2, P1-09 |
 * | `hooks` | `TriggerHook`, `HookContext` | Phase 2 (hooks), P1-04 (runner) |
 * | `api` | `ApiRouteDefinition`, `ApiRouteFactory` | P1-08 |
 * | `auth` | `AuthProvider` | P1-09, P6-02 |
 * | `i18n` | `Translator` | P1-10 |
 *
 * Not re-exported here: `./stubs` (only for generated stubs) and `./testing` (unit tests only).
 */

export type * from "./api";
export type * from "./auth";
export type * from "./clock";
export type * from "./config";
export * from "./errors";
export type * from "./hooks";
export type * from "./i18n";
export * from "./legacy-schema";
export * from "./permissions";
export type * from "./query";
export type * from "./read-model";
export type * from "./repository";
export * from "./request-context";
export type * from "./schema-types";

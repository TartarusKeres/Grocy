// Owner WP: P2-01
// Legacy view `users_dto` (final definition in migrations/0125.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";

import { applyReadModelOptions } from "../auth/permission-views";
import { getUserDisplayName } from "../auth/users";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW users_dto
// AS
// SELECT
//   id,
//   username,
//   first_name,
//   last_name,
//   row_created_timestamp,
//   (CASE
//     WHEN IFNULL(first_name, '') = '' AND IFNULL(last_name, '') != '' THEN last_name
//     WHEN IFNULL(last_name, '') = '' AND IFNULL(first_name, '') != '' THEN first_name
//     WHEN IFNULL(last_name, '') != '' AND IFNULL(first_name, '') != '' THEN first_name || ' ' || last_name
//     ELSE username
//   END
//   ) AS display_name,
//   picture_file_name
// FROM users

/** Port of the view `users_dto` (computed in TypeScript, ordered by `id`). */
export const users_dto: ReadModel<ViewRow<"users_dto">> = {
  name: "users_dto",
  columns: VIEW_SCHEMA.users_dto.map((c) => c.name),
  async query(ctx, options) {
    const users = await createRepository(ctx).find("users", {}, { sort: [["id", "asc"]] });
    const rows = users.map(
      (u): ViewRow<"users_dto"> => ({
        id: u.id,
        username: u.username,
        first_name: u.first_name ?? null,
        last_name: u.last_name ?? null,
        row_created_timestamp: u.row_created_timestamp ?? null,
        // The CASE expression is GetUserDisplayName() (IFNULL(x, '') = '' covers NULL and '').
        display_name: getUserDisplayName(u),
        picture_file_name: u.picture_file_name ?? null,
      }),
    );
    return applyReadModelOptions<ViewRow<"users_dto">>("users_dto", rows, options);
  },
};

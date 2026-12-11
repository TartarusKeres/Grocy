// Owner WP: P2-01
// Legacy view `users_dto` (final definition in migrations/0125.sql).
// Stub created by P1-02: Not implemented (WP P2-01)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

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

export const users_dto: ReadModel<ViewRow<"users_dto">> = stubReadModel("users_dto", "P2-01");

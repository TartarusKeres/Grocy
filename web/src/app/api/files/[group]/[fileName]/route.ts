// Owner WP: P3-11
// Legacy operations (reference/api-endpoints.md):
//   PUT /api/files/{group}/{fileName} -> FilesApiController::UploadFile (permissions: —)
//   GET /api/files/{group}/{fileName} -> FilesApiController::ServeFile (permissions: —)
//   DELETE /api/files/{group}/{fileName} -> FilesApiController::DeleteFile (permissions: —)
// Stub created by P1-02: Not implemented (WP P3-11)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { PUT, GET, DELETE, OPTIONS } = stubApiRoute("P3-11", ["PUT", "GET", "DELETE"]);

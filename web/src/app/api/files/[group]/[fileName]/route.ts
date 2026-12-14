// Owner WP: P3-11
// Legacy operations (reference/api-endpoints.md):
//   PUT /api/files/{group}/{fileName} -> FilesApiController::UploadFile (permissions: —)
//   GET /api/files/{group}/{fileName} -> FilesApiController::ServeFile (permissions: —)
//   DELETE /api/files/{group}/{fileName} -> FilesApiController::DeleteFile (permissions: —)
import { createReadStream } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";

import { apiRoute, emptyResponse, fileResponse, genericError } from "@/server/api";
import { GrocyError, isHttpError } from "@/server/contracts";
import {
  decodeFileName,
  deleteFile,
  fileContentType,
  fileExists,
  requireFileGroup,
  resolveServedFile,
  saveFile,
} from "@/server/services/files";

/** Types a browser would run as a document on this origin: sandboxed (decision `p2-18-files-api`). */
const ACTIVE_CONTENT = new Set(["text/html", "image/svg+xml"]);

/** Legacy controllers answer every `\Exception` with `GenericErrorResponse` (400). */
function asGenericError(error: unknown): Response {
  if (error instanceof GrocyError && !isHttpError(error)) return genericError(error.message);
  throw error;
}

export const { PUT, GET, DELETE, OPTIONS } = apiRoute({
  PUT: {
    handler: async ({ ctx, params, request }) => {
      try {
        const group = requireFileGroup(params.group ?? "");
        const fileName = decodeFileName(params.fileName ?? "");
        await saveFile(ctx, group, fileName, request.body);
        return emptyResponse();
      } catch (error) {
        return asGenericError(error);
      }
    },
  },
  GET: {
    handler: async ({ ctx, params, searchParams }) => {
      // Legacy turns every failure into a 404 with the exception's message (HttpNotFoundException).
      try {
        const group = requireFileGroup(params.group ?? "");
        // `<base64 name>_<base64 download name>` (base64 has no `_`).
        const [stored = "", output] = (params.fileName ?? "").split("_");
        const fileName = decodeFileName(stored);
        const outputName = output === undefined ? fileName : decodeFileName(output);
        const filePath = await resolveServedFile(ctx, group, fileName, searchParams);
        if (!(await fileExists(filePath))) return genericError("File not found", 404);

        const contentType = await fileContentType(filePath);
        const response = fileResponse(
          Readable.toWeb(createReadStream(filePath)) as ReadableStream<Uint8Array>,
          { contentType, fileName: outputName || path.basename(filePath), cache: true },
        );
        response.headers.set("X-Content-Type-Options", "nosniff");
        if (ACTIVE_CONTENT.has(contentType)) {
          response.headers.set(
            "Content-Security-Policy",
            "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:",
          );
        }
        return response;
      } catch (error) {
        if (error instanceof GrocyError) return genericError(error.message, 404);
        throw error;
      }
    },
  },
  DELETE: {
    handler: async ({ ctx, params }) => {
      try {
        const group = requireFileGroup(params.group ?? "");
        await deleteFile(ctx, group, decodeFileName(params.fileName ?? ""));
        return emptyResponse();
      } catch (error) {
        return asGenericError(error);
      }
    },
  },
});

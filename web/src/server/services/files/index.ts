// Owner WP: P2-18
import "server-only";

/** File storage (port of `FilesService` and the file handling of `FilesApiController`). */
export { fileContentType, sniffContentType } from "./content-type";
export {
  FILE_SERVE_TYPE_PICTURE,
  bestFitParam,
  decodeFileName,
  deleteFile,
  downscaleImage,
  downscaledSize,
  fileExists,
  getFilePath,
  requireFileGroup,
  resolveServedFile,
  saveFile,
  storagePath,
  type Size,
} from "./storage";

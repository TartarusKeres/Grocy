// Owner WP: P5-14
/**
 * Recipe picture save steps of `public/viewjs/recipeform.js` (`saveRecipePicture`, the
 * `#delete-current-recipe-picture-button` flow) over the files API, group `recipepictures`.
 * Isomorphic (the browser `fetch` is passed in by the form).
 */
import { fileUrl, uploadFileName } from "@/lib/files";

/** What the picture section holds until the recipe is saved. */
export interface PictureState {
  /** A newly chosen file (uploaded after the recipe is saved). */
  readonly file: File | null;
  /** The trash button was pressed: the current picture is deleted on save. */
  readonly deleteOnSave: boolean;
}

export const NO_PICTURE_CHANGE: PictureState = { file: null, deleteOnSave: false };

export interface PicturePlan {
  /** `picture_file_name` for the recipe body; `undefined` leaves it out. */
  readonly pictureFileName?: string | null;
  /** Stored file to delete before saving the recipe (edit mode). */
  readonly deleteFileName?: string;
  /** File to upload under `pictureFileName` after the recipe is saved. */
  readonly upload?: File;
}

/**
 * Legacy `.save-recipe` click, picture part: a chosen file gets a random name; in edit mode a
 * pending delete wins (body `picture_file_name: null`, the old file is deleted, nothing uploaded).
 */
export function planPictureSave(
  state: PictureState,
  currentFileName: string | null,
  isEdit: boolean,
  random?: () => number,
): PicturePlan {
  if (isEdit && state.deleteOnSave) {
    return currentFileName
      ? { pictureFileName: null, deleteFileName: currentFileName }
      : { pictureFileName: null };
  }
  if (state.file) {
    return { pictureFileName: uploadFileName(state.file.name, random), upload: state.file };
  }
  return {};
}

async function fileRequest(
  fetchFn: typeof fetch,
  method: "PUT" | "DELETE",
  fileName: string,
  body?: Blob,
): Promise<void> {
  const response = await fetchFn(fileUrl("recipepictures", fileName), {
    method,
    body: body ?? null,
    headers: body ? { "Content-Type": body.type || "application/octet-stream" } : undefined,
  });
  if (!response.ok) {
    const error = (await response.json().catch(() => null)) as { error_message?: string } | null;
    throw new Error(error?.error_message ?? `HTTP ${response.status}`);
  }
}

/** `Grocy.Api.UploadFile(file, 'recipepictures', name)`. */
export function uploadRecipePicture(fetchFn: typeof fetch, fileName: string, file: Blob) {
  return fileRequest(fetchFn, "PUT", fileName, file);
}

/** `Grocy.Api.DeleteFile(name, 'recipepictures')`. */
export function deleteRecipePicture(fetchFn: typeof fetch, fileName: string) {
  return fileRequest(fetchFn, "DELETE", fileName);
}

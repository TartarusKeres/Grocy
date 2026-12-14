/**
 * Product picture save steps of `public/viewjs/productform.js` (`saveProductPicture`, the
 * `#delete-current-product-picture-button` flow) and `Grocy.Api.UploadFile` / `DeleteFile`.
 * Isomorphic (the browser `fetch` is passed in by the form).
 */
import { fileUrl, uploadFileName } from "@/lib/files";

/** What the picture section holds until the form is saved. */
export interface PictureState {
  /** A newly chosen file (uploaded after the product is saved). */
  readonly file: File | null;
  /** The trash button was pressed: the current picture is deleted on save. */
  readonly deleteOnSave: boolean;
}

export const NO_PICTURE_CHANGE: PictureState = { file: null, deleteOnSave: false };

/** Selecting a file cancels a pending delete (legacy `#product-picture` change). */
export function pictureSelected(file: File | null): PictureState {
  return { file, deleteOnSave: false };
}

/** The trash button (legacy: also forgets the chosen file's label, keeps the input). */
export function pictureDeleted(): PictureState {
  return { file: null, deleteOnSave: true };
}

export interface PicturePlan {
  /** `picture_file_name` for the product body; `undefined` leaves it out. */
  readonly pictureFileName?: string | null;
  /** Stored file to delete before saving the product (edit mode). */
  readonly deleteFileName?: string;
  /** File to upload under `pictureFileName` after the product is saved. */
  readonly upload?: File;
}

/** Legacy `.save-product-button` click: the picture part of the request. */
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
  const response = await fetchFn(fileUrl("productpictures", fileName), {
    method,
    body: body ?? null,
    headers: body ? { "Content-Type": body.type || "application/octet-stream" } : undefined,
  });
  if (!response.ok) {
    const error = (await response.json().catch(() => null)) as { error_message?: string } | null;
    throw new Error(error?.error_message ?? `HTTP ${response.status}`);
  }
}

/** `Grocy.Api.UploadFile(file, 'productpictures', name)`. */
export function uploadProductPicture(fetchFn: typeof fetch, fileName: string, file: Blob) {
  return fileRequest(fetchFn, "PUT", fileName, file);
}

/** `Grocy.Api.DeleteFile(name, 'productpictures')`. */
export function deleteProductPicture(fetchFn: typeof fetch, fileName: string) {
  return fileRequest(fetchFn, "DELETE", fileName);
}

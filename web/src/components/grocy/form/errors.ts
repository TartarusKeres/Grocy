// Owner WP: P4-02
"use client";

import { toast } from "sonner";

import { GrocyApiError } from "@/client/api";

/** The message 78 legacy forms show when a save fails. */
export const SAVE_ERROR_MESSAGE = "Error while saving, probably this item already exists";

/** Legacy toastr `timeOut` (ms). */
const ERROR_TOAST_DURATION = 20_000;

/** The technical detail legacy shows in its "Error details" box: the API `error_message`. */
export function errorDetails(error: unknown): string | undefined {
  if (error instanceof GrocyApiError) return error.message;
  if (typeof error === "object" && error !== null && "error_message" in error) {
    return String((error as { error_message: unknown }).error_message);
  }
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error || undefined;
  return undefined;
}

/**
 * Port of `Grocy.FrontendHelpers.ShowGenericError`: an error toast with the legacy message and
 * the technical detail (shown inline instead of behind a click, decision p4-02-error-details-inline).
 */
export function showGenericError(message: string, error?: unknown): void {
  const details = errorDetails(error);
  toast.error(message, {
    description: details && details !== message ? details : undefined,
    duration: ERROR_TOAST_DURATION,
  });
  if (error !== undefined) console.error(error);
}

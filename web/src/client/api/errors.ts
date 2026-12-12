// Owner WP: P1-11
/** Error for a non-2xx API answer. `message` is the legacy `error_message` text. */
export class GrocyApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(status: number, message: string, body?: unknown) {
    super(message);
    this.name = "GrocyApiError";
    this.status = status;
    this.body = body;
  }
}

/** Builds a `GrocyApiError` from a failed response body (JSON `{ error_message }` or text). */
export function parseApiError(status: number, text: string): GrocyApiError {
  let body: unknown = text;
  try {
    body = JSON.parse(text);
  } catch {
    // not JSON: keep the text
  }
  const msg =
    typeof body === "object" && body !== null && "error_message" in body
      ? String((body as { error_message: unknown }).error_message)
      : text || `Request failed (${status})`;
  return new GrocyApiError(status, msg, body);
}

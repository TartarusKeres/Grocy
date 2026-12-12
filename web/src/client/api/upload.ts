// Owner WP: P1-11
import { basePath } from "./client";
import { parseApiError } from "./errors";

/** Port of `Grocy.Api.UploadFile`: PUT binary body to `/api/files/<group>/<base64 file name>`. */
export async function uploadFile(
  file: Blob,
  group: string,
  fileName: string,
  fetchImpl: typeof fetch = fetch,
): Promise<Record<string, unknown>> {
  const name = btoa(String.fromCharCode(...new TextEncoder().encode(fileName)));
  const res = await fetchImpl(`${basePath}/api/files/${group}/${name}`, {
    method: "PUT",
    headers: { "Content-Type": "application/octet-stream" },
    body: file,
  });
  if (!res.ok) throw parseApiError(res.status, await res.text());
  return res.status === 200 ? ((await res.json()) as Record<string, unknown>) : {};
}

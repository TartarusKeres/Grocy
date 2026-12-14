// Owner WP: P5-16
/**
 * Writes of the chores pages through the typed `/api` client (P1-11): the legacy
 * `Grocy.Api.Post/Put/Delete` calls of the chores view JS.
 */
import { api } from "@/client/api";
import type { paths } from "@/generated/openapi";

type ObjectBody = paths["/objects/{entity}"]["post"]["requestBody"]["content"]["application/json"];

/** `POST chores/{id}/execute`; returns the new `chores_log` id. */
export async function trackChore(
  choreId: number,
  body: { tracked_time: string; skipped: boolean; done_by?: number },
): Promise<number> {
  const { data } = await api.POST("/chores/{choreId}/execute", {
    params: { path: { choreId } },
    body,
  });
  return Number((data as { id?: unknown } | undefined)?.id);
}

/** `POST chores/executions/{id}/undo`. */
export async function undoChoreExecution(executionId: number): Promise<void> {
  await api.POST("/chores/executions/{executionId}/undo", {
    params: { path: { executionId } },
  });
}

/** `POST chores/executions/calculate-next-assignments` for one chore. */
export async function calculateNextAssignments(choreId: number): Promise<void> {
  await api.POST("/chores/executions/calculate-next-assignments", {
    body: { chore_id: choreId },
  });
}

/** `POST chores/{keep}/merge/{remove}`. */
export async function mergeChores(keepId: number, removeId: number): Promise<void> {
  await api.POST("/chores/{choreIdToKeep}/merge/{choreIdToRemove}", {
    params: { path: { choreIdToKeep: keepId, choreIdToRemove: removeId } },
  });
}

/** `POST objects/chores` (create, returns the id) or `PUT objects/chores/{id}`. */
export async function saveChore(id: number | null, body: Record<string, unknown>): Promise<number> {
  if (id === null) {
    const { data } = await api.POST("/objects/{entity}", {
      params: { path: { entity: "chores" } },
      body: body as unknown as ObjectBody,
    });
    return Number((data as { created_object_id?: unknown } | undefined)?.created_object_id);
  }
  await api.PUT("/objects/{entity}/{objectId}", {
    params: { path: { entity: "chores", objectId: id } },
    body: body as unknown as ObjectBody,
  });
  return id;
}

/** `DELETE objects/chores/{id}`. */
export async function deleteChore(id: number): Promise<void> {
  await api.DELETE("/objects/{entity}/{objectId}", {
    params: { path: { entity: "chores", objectId: id } },
  });
}

// Owner WP: P4-12
/** API call of the chore card (legacy `Grocy.Api.Get('chores/' + choreId)` in chorecard.js). */
import { api } from "@/client/api";
import type { components } from "@/generated/openapi";

type UserDto = components["schemas"]["UserDto"];

/**
 * `GET /api/chores/{choreId}` as the server sends it. The OpenAPI schema names the count
 * `track_count`, but legacy (and P3-09) answer `tracked_count`.
 */
export interface ChoreDetails {
  /** The `chores` row (only the fields the card reads are typed). */
  chore: {
    id: number;
    name: string;
    description?: string | null;
    track_date_only?: number | string | null;
  };
  last_tracked: string | null;
  tracked_count: number | null;
  last_done_by: UserDto | null;
  next_estimated_execution_time: string | null;
  next_execution_assigned_user: UserDto | null;
  average_execution_frequency_hours: number | null;
}

export async function fetchChoreDetails(choreId: number): Promise<ChoreDetails> {
  const { data } = await api.GET("/chores/{choreId}", { params: { path: { choreId } } });
  return data as unknown as ChoreDetails;
}

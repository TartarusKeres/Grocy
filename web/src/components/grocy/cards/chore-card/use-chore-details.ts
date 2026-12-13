// Owner WP: P4-12
"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchChoreDetails } from "./api";

/** Query key of one chore's details; invalidate it after tracking or undoing an execution. */
export function choreDetailsQueryKey(choreId: number | null) {
  return ["chores", choreId, "details"] as const;
}

/** Legacy `Grocy.Api.Get('chores/' + choreId)`; idle while `choreId` is null. */
export function useChoreDetails(choreId: number | null) {
  return useQuery({
    queryKey: choreDetailsQueryKey(choreId),
    queryFn: () => fetchChoreDetails(choreId as number),
    enabled: choreId !== null,
  });
}

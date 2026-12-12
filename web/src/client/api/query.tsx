"use client";
// Owner WP: P1-11
import {
  MutationCache,
  QueryClient,
  QueryClientProvider,
  type QueryKey,
} from "@tanstack/react-query";
import { useMutation } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

/** Query-key conventions. */
export const queryKeys = {
  objects: (entity: string, params?: unknown) => ["objects", entity, params ?? {}] as const,
  stock: (...parts: unknown[]) => ["stock", ...parts] as const,
};

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, retry: false } },
    mutationCache: new MutationCache({
      onError: (error) => {
        toast.error(error.message);
      },
    }),
  });
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(makeQueryClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

/** Mutation helper: runs `fn`, invalidates `invalidate` keys on success; errors toast via the cache. */
export function useApiMutation<TVars, TData>(
  fn: (vars: TVars) => Promise<TData>,
  invalidate: QueryKey[] = [],
) {
  return useMutation({
    mutationFn: fn,
    onSuccess: async (_d, _v, _r, ctx) => {
      await Promise.all(invalidate.map((queryKey) => ctx.client.invalidateQueries({ queryKey })));
    },
  });
}

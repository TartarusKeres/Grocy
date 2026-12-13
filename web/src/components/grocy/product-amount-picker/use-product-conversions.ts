// Owner WP: P4-06
"use client";

import { useQuery } from "@tanstack/react-query";

import { api, queryKeys } from "@/client/api";

import type { QuantityUnitLike, ResolvedConversion } from "./conversions";

type Entity = "quantity_unit_conversions_resolved" | "quantity_units";

async function listObjects<R>(entity: Entity, query: string[]): Promise<R[]> {
  const { data } = await api.GET("/objects/{entity}", {
    params: { path: { entity }, query: query.length ? { "query[]": query } : {} },
  });
  return (data ?? []) as unknown as R[];
}

/** The product's rows of `quantity_unit_conversions_resolved` (legacy `Grocy.QuantityUnitConversionsResolved`). */
export function useProductConversions(productId: number | null) {
  return useQuery({
    queryKey: queryKeys.objects("quantity_unit_conversions_resolved", { product_id: productId }),
    queryFn: () =>
      listObjects<ResolvedConversion>("quantity_unit_conversions_resolved", [
        `product_id=${productId}`,
      ]),
    enabled: productId !== null,
  });
}

/** All quantity units (legacy `Grocy.QuantityUnits`). */
export function useQuantityUnits() {
  return useQuery({
    queryKey: queryKeys.objects("quantity_units"),
    queryFn: () => listObjects<QuantityUnitLike>("quantity_units", []),
  });
}

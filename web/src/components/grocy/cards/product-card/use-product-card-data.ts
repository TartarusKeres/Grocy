// Owner WP: P4-07
"use client";

import { useQuery } from "@tanstack/react-query";

import { api, queryKeys } from "@/client/api";

import type { PriceHistoryPoint, ProductDetails } from "./view-model";

/** Query key of the card's product details; invalidate it after a booking (legacy `Refresh`). */
export function productDetailsQueryKey(productId: number) {
  return queryKeys.stock("products", productId);
}

/** Query key of the card's price history. */
export function productPriceHistoryQueryKey(productId: number) {
  return queryKeys.stock("products", productId, "price-history");
}

/** `GET /stock/products/{productId}`. */
export function useProductDetails(productId: number | null) {
  return useQuery({
    queryKey: productDetailsQueryKey(productId ?? 0),
    queryFn: async () => {
      const { data } = await api.GET("/stock/products/{productId}", {
        params: { path: { productId: productId ?? 0 } },
      });
      return data as unknown as ProductDetails;
    },
    enabled: productId !== null,
  });
}

/** `GET /stock/products/{productId}/price-history` (only with stock price tracking). */
export function useProductPriceHistory(productId: number | null, enabled = true) {
  return useQuery({
    queryKey: productPriceHistoryQueryKey(productId ?? 0),
    queryFn: async () => {
      const { data } = await api.GET("/stock/products/{productId}/price-history", {
        params: { path: { productId: productId ?? 0 } },
      });
      return (data ?? []) as unknown as PriceHistoryPoint[];
    },
    enabled: enabled && productId !== null,
  });
}

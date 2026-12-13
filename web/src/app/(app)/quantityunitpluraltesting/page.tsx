// Owner WP: P5-04
// Legacy route (reference/ui-routes.md):
//   GET /quantityunitpluraltesting -> StockController::QuantityUnitPluralFormTesting
import { QuPluralTesting } from "@/features/master-data/components/qu-plural-testing";
import { loadQuantityUnits, parseObjectId } from "@/features/master-data/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export default async function Page({ searchParams }: PageProps<"/quantityunitpluraltesting">) {
  const ctx = await getPageRequestContext();
  const raw = (await searchParams).qu;
  const qu = typeof raw === "string" ? parseObjectId(raw) : null;
  const units = await loadQuantityUnits(ctx, false);
  return (
    <QuPluralTesting
      units={units}
      initialQuId={typeof qu === "number" && units.some((u) => u.id === qu) ? qu : null}
    />
  );
}

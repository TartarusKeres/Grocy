// Owner WP: P5-08
"use client";

/** The `/purchase` page: BookingPage with the scan mode toggle and the product card. */
import { ProductCard } from "@/components/grocy/cards/product-card";
import { BookingPage } from "@/components/grocy/page-templates";
import { useProductPicker } from "@/components/grocy/product-picker";
import { useUserSetting } from "@/components/providers/user-settings";
import { uiSound } from "@/components/runtime/ui-sound";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { SCAN_MODE_HINT, settingBool } from "../logic";
import type { PurchasePageData } from "../types";

import { PurchaseForm } from "./purchase-form";

export function PurchasePage({ data }: { data: PurchasePageData }) {
  const picker = useProductPicker();
  const [scanSetting, saveScanSetting] = useUserSetting("scan_mode_purchase_enabled");
  // Legacy forces scan mode off in a dialog (`?embedded`).
  const scanMode = !data.query.embedded && settingBool(scanSetting);
  const productId = picker.selection?.product_id ?? null;

  const scanToggle = data.query.embedded ? null : (
    <Button
      type="button"
      id="scan-mode-button"
      aria-pressed={scanMode}
      title={SCAN_MODE_HINT}
      className={cn(
        "text-white",
        scanMode ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700",
      )}
      onClick={() => {
        if (!scanMode) uiSound.askForPermission();
        void saveScanSetting(!scanMode);
      }}
    >
      Scan mode <span id="scan-mode-status">{scanMode ? "on" : "off"}</span>
    </Button>
  );

  return (
    <BookingPage
      title="Purchase"
      actions={scanToggle}
      sideCardTitle="Product overview"
      sideCard={
        data.query.embedded || productId === null ? null : (
          <ProductCard productId={productId} formatOptions={data.formatOptions} />
        )
      }
    >
      <PurchaseForm data={data} picker={picker} scanMode={scanMode} />
    </BookingPage>
  );
}

// Owner WP: ADD-001
import "server-only";

/**
 * Server reads of the quick scan page: the same reads as `/purchase` (products, locations, stores,
 * conversions) plus the defaults the consume and transfer pages read, and the user's modes.
 */
import { loadPurchasePage } from "@/features/purchase/server/load";
import { settingBool, settingNumber } from "@/features/purchase/logic";
import type { RequestContext } from "@/server/contracts";

import { availableModes } from "../logic";
import type { ScanPageData } from "../types";

export async function loadScanPage(ctx: RequestContext): Promise<ScanPageData> {
  const purchase = await loadPurchasePage(ctx, {});
  const setting = (key: string) => ctx.userSettings.get(key);
  const on = (flag: Parameters<RequestContext["config"]["isFeatureEnabled"]>[0]) =>
    ctx.config.isFeatureEnabled(flag);
  const locationTracking = purchase.flags.locationTracking;
  return {
    products: purchase.products,
    locations: purchase.locations,
    shoppingLocations: purchase.shoppingLocations,
    conversions: purchase.conversions,
    flags: {
      ...purchase.flags,
      openedTracking: on("STOCK_PRODUCT_OPENED_TRACKING"),
      cameraScanning: !on("DISABLE_BROWSER_BARCODE_CAMERA_SCANNING"),
    },
    defaults: {
      purchaseAmount: settingNumber(await setting("stock_default_purchase_amount"), 1),
      consumeAmount: settingNumber(await setting("stock_default_consume_amount"), 1),
      useQuickConsumeAmount: settingBool(
        await setting("stock_default_consume_amount_use_quick_consume_amount"),
      ),
      transferAmount: settingNumber(await setting("stock_default_transfer_amount"), 1),
    },
    modes: availableModes(ctx.permissions, locationTracking),
    mayOpen: ctx.permissions.has("STOCK_OPEN"),
    formatOptions: purchase.formatOptions,
  };
}

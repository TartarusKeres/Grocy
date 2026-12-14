// Owner WP: P5-13
/** Status icon of a recipe or ingredient (legacy check / exclamation / times); always with text. */
import { CheckIcon, CircleAlertIcon, XIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import type { RecipeStatus } from "../types";

export function StatusIcon({ status, className }: { status: RecipeStatus; className?: string }) {
  const Icon =
    status === "Xenoughinstock"
      ? CheckIcon
      : status === "enoughinstockwithshoppinglist"
        ? CircleAlertIcon
        : XIcon;
  return (
    <Icon
      aria-hidden="true"
      className={cn(
        "inline size-4 shrink-0 align-text-bottom",
        status === "Xenoughinstock"
          ? "text-success"
          : status === "enoughinstockwithshoppinglist"
            ? "text-warning-text"
            : "text-destructive",
        className,
      )}
    />
  );
}

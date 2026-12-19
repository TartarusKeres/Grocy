"use client";
// Owner WP: ADD-002
import { ArrowLeftIcon } from "lucide-react";
import type { MouseEvent, ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { useBack } from "./use-back";

/** A plain left click (no modifier, main button): the only click Back handles itself. */
function isPlainClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
  );
}

export interface BackAnchorProps {
  /** The parent screen: the link's `href`, and the target when there is no in-app history. */
  readonly fallbackHref: string;
  readonly children: ReactNode;
  readonly className?: string;
  readonly variant?: "ghost" | "outline";
  readonly size?: "sm" | "lg";
  readonly "data-testid"?: string;
}

/**
 * A real `<a href={fallbackHref}>` (works without JS, opens in a new tab) whose plain click goes
 * back through `useBack`: `?returnto=`, then in-app history, then the fallback.
 */
export function BackAnchor({
  fallbackHref,
  children,
  className,
  variant = "ghost",
  size = "sm",
  ...rest
}: BackAnchorProps) {
  const back = useBack(fallbackHref);
  return (
    <Button asChild variant={variant} size={size} className={className}>
      <a
        href={fallbackHref}
        data-testid={rest["data-testid"]}
        onClick={(event) => {
          if (event.defaultPrevented || !isPlainClick(event)) return;
          event.preventDefault();
          back();
        }}
      >
        {children}
      </a>
    </Button>
  );
}

/** The small "Back" link above a second-level screen's `<h1>` (ADD-002). */
export function BackLink({
  fallbackHref,
  className,
}: {
  readonly fallbackHref: string;
  readonly className?: string;
}) {
  return (
    <BackAnchor
      fallbackHref={fallbackHref}
      data-testid="back-link"
      className={cn("-ml-2.5 w-fit text-muted-foreground max-md:-ml-2", className)}
    >
      <ArrowLeftIcon aria-hidden="true" />
      Back
    </BackAnchor>
  );
}

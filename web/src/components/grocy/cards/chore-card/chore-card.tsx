// Owner WP: P4-12
"use client";

import Link from "next/link";
import { useState } from "react";

import { RichTextContent } from "@/components/grocy/rich-text";
import { useOptionalShell } from "@/components/providers/shell";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { PencilIcon } from "lucide-react";

import { useChoreDetails } from "./use-chore-details";
import { choreCardView, type ChoreCardView } from "./view";

const systemNow = () => new Date();

export interface ChoreCardProps {
  /** The chore to show; `null` shows the empty card with disabled buttons (legacy initial state). */
  choreId: number | null;
  /** Clock for the contextual "timeago" text (tests). */
  now?: () => Date;
  className?: string;
}

/**
 * Port of the chore card (views/components/chorecard.blade.php + chorecard.js): name,
 * description, tracked count, average execution frequency, last tracked (with timeago) and,
 * when chore assignments are enabled, who did it last.
 */
export function ChoreCard({ choreId, now = systemNow, className }: ChoreCardProps) {
  const { data } = useChoreDetails(choreId);
  // Assignments flag defaults to on (legacy default) outside the app shell.
  const shell = useOptionalShell();
  const showLastDoneBy = shell ? shell.featureFlags.CHORES_ASSIGNMENTS === true : true;
  const [clock] = useState(now);
  const view = data && data.chore.id === choreId ? choreCardView(data, clock) : null;

  return (
    <Card data-slot="chore-card" aria-label="Chore overview" className={className}>
      <CardHeader className="border-b">
        <CardTitle className="text-sm font-normal">Chore overview</CardTitle>
        <CardAction className="flex gap-1">
          <HeaderLink href={view?.journalHref}>Chore journal</HeaderLink>
          <Tooltip>
            <TooltipTrigger asChild>
              <HeaderLink href={view?.editHref} label="Edit chore">
                <PencilIcon aria-hidden />
              </HeaderLink>
            </TooltipTrigger>
            <TooltipContent>Edit chore</TooltipContent>
          </Tooltip>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-1 text-sm">
        <ChoreCardBody view={view} showLastDoneBy={showLastDoneBy} />
      </CardContent>
    </Card>
  );
}

type HeaderLinkProps = Omit<React.ComponentProps<typeof Button>, "asChild" | "children"> & {
  href: string | undefined;
  label?: string;
  children: React.ReactNode;
};

/** A header button that is disabled until the chore is loaded (legacy `.disabled` links). */
function HeaderLink({ href, label, children, ...rest }: HeaderLinkProps) {
  if (!href) {
    return (
      <Button variant="outline" size="xs" disabled aria-label={label} {...rest}>
        {children}
      </Button>
    );
  }
  return (
    <Button variant="outline" size="xs" asChild {...rest}>
      <Link href={href} aria-label={label}>
        {children}
      </Link>
    </Button>
  );
}

function ChoreCardBody({
  view,
  showLastDoneBy,
}: {
  view: ChoreCardView | null;
  showLastDoneBy: boolean;
}) {
  return (
    <>
      {/* FIX-008 A6: no empty heading before a chore is chosen; h2 below the page h1. */}
      {view?.name ? (
        <h2 className="text-xl font-semibold" data-testid="chore-card-name">
          {view.name}
        </h2>
      ) : null}
      <RichTextContent html={view?.descriptionHtml} className="text-muted-foreground" />
      <Fact label="Tracked count" testId="chore-card-tracked-count">
        {view?.trackedCount}
      </Fact>
      <Fact label="Average execution frequency" testId="chore-card-average-frequency">
        {view?.averageFrequency}
      </Fact>
      <Fact label="Last tracked" testId="chore-card-last-tracked">
        {view?.lastTracked}
        {view?.lastTrackedRelative ? (
          <span className="ml-1 text-xs text-muted-foreground">{view.lastTrackedRelative}</span>
        ) : null}
      </Fact>
      {showLastDoneBy ? (
        <Fact label="Last done by" testId="chore-card-last-done-by">
          {view?.lastDoneBy}
        </Fact>
      ) : null}
    </>
  );
}

function Fact({
  label,
  testId,
  children,
}: {
  label: string;
  testId: string;
  children: React.ReactNode;
}) {
  return (
    <p>
      <strong>{label}:</strong> <span data-testid={testId}>{children}</span>
    </p>
  );
}

export interface ChoreCardDialogProps {
  /** The chore to show; the dialog is open while it is not null. */
  choreId: number | null;
  onClose: () => void;
  now?: () => Date;
}

/** The card as a modal (legacy `asModal` + `.chorecard-trigger` links on the chores overview). */
export function ChoreCardDialog({ choreId, onClose, now }: ChoreCardDialogProps) {
  return (
    <Dialog open={choreId !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false}>
        <DialogTitle className="sr-only">Chore overview</DialogTitle>
        <ChoreCard choreId={choreId} now={now} />
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">Close</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

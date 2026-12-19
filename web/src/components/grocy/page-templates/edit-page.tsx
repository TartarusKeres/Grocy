"use client";
// Owner WP: P4-11
/**
 * EditPage: every legacy `…form` view. Title "Create X" / "Edit X", a form capped at ~720 px split
 * into `EditSection`s, and an `EditFooter` with Save (primary) and Cancel that sticks to the bottom
 * on mobile. The same body renders inside a Dialog (`mode="dialog"`) when another workflow creates
 * an entity ("Create product" from the product picker); the caller gets the new id from its own
 * `onSubmit` and closes the dialog through `onOpenChange(false)`.
 *
 * ```tsx
 * <EditPage title={id ? "Edit location" : "Create location"}>
 *   <GrocyForm form={form} onSubmit={save} initialFocus="name">
 *     <EditSection><TextField name="name" label="Name" required /></EditSection>
 *     <EditFooter cancelHref="/locations"><SubmitButton>Save</SubmitButton></EditFooter>
 *   </GrocyForm>
 * </EditPage>
 * ```
 */
import { createContext, useContext, useRef, type ReactNode } from "react";

import { BackAnchor } from "@/components/grocy/navigation/back-link";
import { captureFocusReturn, type RestoreFocus } from "@/components/providers/focus-return";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import { PageHeader, type PageBack } from "./page-header";

export type EditPageMode = "page" | "dialog";

const EditModeContext = createContext<EditPageMode>("page");

/** Whether the surrounding `EditPage` is a page or a dialog. */
export function useEditPageMode(): EditPageMode {
  return useContext(EditModeContext);
}

interface EditPageBaseProps {
  /** "Create X" or "Edit X" (legacy wording). */
  readonly title: ReactNode;
  readonly description?: ReactNode;
  /** Secondary header actions (page mode only), e.g. "Delete". */
  readonly actions?: ReactNode;
  /** The form (a `GrocyForm` containing sections and an `EditFooter`). */
  readonly children: ReactNode;
  readonly className?: string;
}

export interface EditPageAsPageProps extends EditPageBaseProps {
  readonly mode?: "page";
  /** "Back" above the title (ADD-002); `fallbackHref` is the parent list. */
  readonly back?: PageBack;
}

export interface EditPageAsDialogProps extends EditPageBaseProps {
  readonly mode: "dialog";
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

export type EditPageProps = EditPageAsPageProps | EditPageAsDialogProps;

export function EditPage(props: EditPageProps) {
  const { title, description, actions, children, className } = props;
  // Dialog mode: focus returns to the opener on Escape, Cancel and Save (FIX-008 A3).
  const restoreFocus = useRef<RestoreFocus | null>(null);
  if (props.mode === "dialog") {
    return (
      <Dialog open={props.open} onOpenChange={props.onOpenChange}>
        <DialogContent
          onOpenAutoFocus={() => {
            restoreFocus.current = captureFocusReturn();
          }}
          onCloseAutoFocus={(event) => {
            const restore = restoreFocus.current;
            restoreFocus.current = null;
            if (!restore) return;
            event.preventDefault();
            restore();
          }}
          data-template="edit-page"
          data-mode="dialog"
          className={cn("max-h-[90dvh] overflow-y-auto sm:max-w-2xl", className)}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description ? <DialogDescription>{description}</DialogDescription> : null}
          </DialogHeader>
          <EditModeContext.Provider value="dialog">{children}</EditModeContext.Provider>
        </DialogContent>
      </Dialog>
    );
  }
  return (
    <div
      data-template="edit-page"
      data-mode="page"
      className={cn("mx-auto grid w-full max-w-[720px] gap-4", className)}
    >
      <PageHeader title={title} description={description} actions={actions} back={props.back} />
      <EditModeContext.Provider value="page">{children}</EditModeContext.Provider>
    </div>
  );
}

export interface EditSectionProps {
  /** Section heading; omit for an untitled first section. */
  readonly title?: ReactNode;
  readonly description?: ReactNode;
  readonly children: ReactNode;
  readonly className?: string;
}

/** A group of fields: a Card on the page, plain spacing inside a dialog. */
export function EditSection({ title, description, children, className }: EditSectionProps) {
  const mode = useEditPageMode();
  if (mode === "dialog") {
    return (
      <section className={cn("grid gap-4", className)}>
        {title ? <h3 className="font-medium">{title}</h3> : null}
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
        {children}
      </section>
    );
  }
  return (
    <Card className={className}>
      {title || description ? (
        <CardHeader>
          {title ? (
            <CardTitle>
              <h2>{title}</h2>
            </CardTitle>
          ) : null}
          {description ? <CardDescription>{description}</CardDescription> : null}
        </CardHeader>
      ) : null}
      <CardContent className="grid gap-4">{children}</CardContent>
    </Card>
  );
}

export interface EditFooterProps {
  /** The submit button(s): `<SubmitButton>Save</SubmitButton>` first (Enter uses the first). */
  readonly children: ReactNode;
  /**
   * Page mode: Cancel goes back like the Back link (ADD-002): `?returnto=`, then the previous in-app
   * page, else here.
   */
  readonly cancelHref?: string;
  /** Cancel handler; in dialog mode Cancel closes the dialog when this is omitted. */
  readonly onCancel?: () => void;
  /** Default "Cancel". */
  readonly cancelLabel?: string;
}

/**
 * Save + Cancel. Place it inside the form. Sticky at the bottom of the viewport below `md` so Save
 * stays reachable on phones; a dialog footer in dialog mode.
 */
export function EditFooter({
  children,
  cancelHref,
  onCancel,
  cancelLabel = "Cancel",
}: EditFooterProps) {
  const mode = useEditPageMode();
  let cancel: ReactNode = null;
  if (onCancel) {
    cancel = (
      <Button type="button" variant="outline" size="lg" onClick={onCancel}>
        {cancelLabel}
      </Button>
    );
  } else if (mode === "dialog") {
    cancel = (
      <DialogClose asChild>
        <Button type="button" variant="outline" size="lg">
          {cancelLabel}
        </Button>
      </DialogClose>
    );
  } else if (cancelHref) {
    cancel = (
      <BackAnchor fallbackHref={cancelHref} variant="outline" size="lg">
        {cancelLabel}
      </BackAnchor>
    );
  }
  return (
    <div
      data-slot="edit-footer"
      className={cn(
        "flex flex-row-reverse flex-wrap items-center justify-start gap-2",
        mode === "page" &&
          "sticky bottom-0 z-10 -mx-4 border-t bg-background px-4 py-3 md:static md:mx-0 md:border-0 md:bg-transparent md:p-0",
      )}
    >
      {children}
      {cancel}
    </div>
  );
}

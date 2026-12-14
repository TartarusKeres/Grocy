"use client";

/**
 * The "Picture" section of the product form (views/productform.blade.php, `#product-picture`):
 * file input, trash button, current picture (downscaled to 400 px wide) and the legacy hints.
 */
import { TrashIcon } from "lucide-react";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fileUrl } from "@/lib/files";

import { pictureDeleted, pictureSelected, type PictureState } from "../picture";

export interface ProductPictureProps {
  /** Stored picture of the product being edited; `null` in create mode or without a picture. */
  readonly currentFileName: string | null;
  readonly isEdit: boolean;
  readonly value: PictureState;
  readonly onChange: (value: PictureState) => void;
}

export function ProductPicture({ currentFileName, isEdit, value, onChange }: ProductPictureProps) {
  const inputId = useId();
  const showCurrent = isEdit && currentFileName !== null;
  const label = value.file?.name ?? (value.deleteOnSave ? null : currentFileName);

  return (
    <section className="mt-8 space-y-2">
      <h2 className="text-lg font-semibold">Picture</h2>
      <div className="flex w-full max-w-xl items-center gap-2">
        <Label htmlFor={inputId} className="sr-only">
          Picture
        </Label>
        <Input
          id={inputId}
          type="file"
          accept="image/*"
          onChange={(e) => onChange(pictureSelected(e.currentTarget.files?.[0] ?? null))}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Delete picture"
          onClick={() => onChange(pictureDeleted())}
        >
          <TrashIcon aria-hidden />
        </Button>
      </div>
      <p className="text-sm text-muted-foreground" data-testid="product-picture-label">
        {label ?? "No file selected"}
      </p>
      {showCurrent ? (
        <>
          {value.file === null && !value.deleteOnSave ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={fileUrl("productpictures", currentFileName, { picture: { width: 400 } })}
              alt="Current picture"
              loading="lazy"
              className="mt-2 mb-5 h-auto max-w-full rounded-md border p-1"
            />
          ) : null}
          {value.deleteOnSave ? (
            <p className="pb-5 text-sm text-muted-foreground italic">
              The current picture will be deleted on save
            </p>
          ) : null}
        </>
      ) : (
        <p className="pb-5 text-sm text-muted-foreground italic">No picture available</p>
      )}
    </section>
  );
}

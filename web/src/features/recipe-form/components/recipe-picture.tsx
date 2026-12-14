// Owner WP: P5-14
"use client";

/**
 * The "Picture" section of the recipe form (views/recipeform.blade.php, `#recipe-picture`): file
 * input, trash button, current picture (downscaled to 400 px wide) and the legacy hints.
 */
import { TrashIcon } from "lucide-react";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fileUrl } from "@/lib/files";

import type { PictureState } from "../picture";

export interface RecipePictureProps {
  readonly currentFileName: string | null;
  readonly value: PictureState;
  readonly onChange: (value: PictureState) => void;
}

export function RecipePicture({ currentFileName, value, onChange }: RecipePictureProps) {
  const inputId = useId();
  const label = value.file?.name ?? (value.deleteOnSave ? null : currentFileName);

  return (
    <Card data-section="picture">
      <CardHeader>
        <CardTitle>
          <h2>Picture</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-2">
        <div className="flex w-full items-center gap-2">
          <Label htmlFor={inputId} className="sr-only">
            Picture
          </Label>
          <Input
            id={inputId}
            type="file"
            accept="image/*"
            onChange={(e) =>
              onChange({ file: e.currentTarget.files?.[0] ?? null, deleteOnSave: false })
            }
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Delete picture"
            onClick={() => onChange({ file: null, deleteOnSave: true })}
          >
            <TrashIcon aria-hidden />
          </Button>
        </div>
        <p className="text-sm text-muted-foreground" data-testid="recipe-picture-label">
          {label ?? "No file selected"}
        </p>
        {currentFileName !== null ? (
          <>
            {value.file === null && !value.deleteOnSave ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={fileUrl("recipepictures", currentFileName, { picture: { width: 400 } })}
                alt="Current picture"
                loading="lazy"
                className="h-auto max-w-full rounded-md border p-1"
              />
            ) : null}
            {value.deleteOnSave ? (
              <p className="text-sm text-muted-foreground italic">
                The current picture will be deleted on save
              </p>
            ) : null}
          </>
        ) : (
          <p className="text-sm text-muted-foreground italic">No picture available</p>
        )}
      </CardContent>
    </Card>
  );
}

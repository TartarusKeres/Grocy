"use client";
// Owner WP: P5-02
// Legacy: views/userpermissions.blade.php, components/userpermission_select.blade.php,
// public/viewjs/userpermissions.js
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { api } from "@/client/api";
import { errorDetails } from "@/components/grocy/form";
import { EditFooter, EditPage, EditSection } from "@/components/grocy/page-templates";
import { useConfirm } from "@/components/providers/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

import {
  buildPermissionTree,
  disabledPermissions,
  permissionsToSave,
  togglePermission,
  type PermissionNode,
  type PermissionRow,
} from "./permission-tree";

function PermissionList({
  nodes,
  checked,
  disabled,
  onToggle,
  nested,
}: {
  readonly nodes: readonly PermissionNode[];
  readonly checked: ReadonlySet<number>;
  readonly disabled: ReadonlySet<number>;
  readonly onToggle: (node: PermissionNode, value: boolean) => void;
  readonly nested?: boolean;
}) {
  const visible = nodes.filter((node) => !node.dropped);
  if (visible.length === 0) return null;
  return (
    <ul className={nested ? "mt-2 grid gap-2 border-l pl-6" : "grid gap-2"}>
      {visible.map((node) => {
        const id = `perm-${node.id}`;
        return (
          <li key={node.id}>
            <div className="flex items-center gap-2">
              <Checkbox
                id={id}
                name={node.name}
                checked={checked.has(node.id)}
                disabled={disabled.has(node.id)}
                onCheckedChange={(value) => onToggle(node, value === true)}
              />
              <Label htmlFor={id} className="font-normal">
                {node.label}
              </Label>
            </div>
            <PermissionList
              nodes={node.children}
              checked={checked}
              disabled={disabled}
              onToggle={onToggle}
              nested
            />
          </li>
        );
      })}
    </ul>
  );
}

export function PermissionsEditor({
  userId,
  userDisplayName,
  rows,
  isSelf,
}: {
  readonly userId: number;
  readonly userDisplayName: string;
  readonly rows: readonly PermissionRow[];
  /** Editing your own permissions: unticking ADMIN asks first. */
  readonly isSelf: boolean;
}) {
  const confirm = useConfirm();
  const tree = useMemo(() => buildPermissionTree(rows), [rows]);
  const [checked, setChecked] = useState<ReadonlySet<number>>(tree.granted);
  const [saving, setSaving] = useState(false);
  const disabled = useMemo(() => disabledPermissions(tree.roots, checked), [tree, checked]);

  const onToggle = (node: PermissionNode, value: boolean) => {
    setChecked((current) => togglePermission(tree.roots, current, node.id, value));
    if (isSelf && node.name === "ADMIN" && !value) {
      void confirm({
        title: "Are you sure you want to remove full permissions for yourself?",
      }).then((ok) => {
        if (!ok) setChecked((current) => togglePermission(tree.roots, current, node.id, true));
      });
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      await api.PUT("/users/{userId}/permissions", {
        params: { path: { userId } },
        body: { permissions: permissionsToSave(tree.roots, checked) },
      });
      toast.success("Permissions saved");
    } catch (error) {
      toast.error(errorDetails(error) ?? "Error while saving");
    } finally {
      setSaving(false);
    }
  };

  return (
    <EditPage
      back={{ fallbackHref: "/users" }}
      title={
        <>
          Permissions{" "}
          <span className="text-base font-normal text-muted-foreground">
            User <strong>{userDisplayName}</strong>
          </span>
        </>
      }
    >
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <EditSection>
          <fieldset disabled={saving} className="contents">
            <legend className="sr-only">Permissions</legend>
            <PermissionList
              nodes={tree.roots}
              checked={checked}
              disabled={disabled}
              onToggle={onToggle}
            />
          </fieldset>
        </EditSection>
        <EditFooter cancelHref="/users">
          <Button type="submit" disabled={saving}>
            Save
          </Button>
        </EditFooter>
      </form>
    </EditPage>
  );
}

"use client";
// Owner WP: P5-02
// Legacy: views/userform.blade.php, public/viewjs/userform.js
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef } from "react";
import { z } from "zod";

import { api } from "@/client/api";
import {
  CheckboxField,
  GrocyForm,
  SubmitButton,
  TextField,
  useGrocyForm,
} from "@/components/grocy/form";
import { EditFooter, EditPage, EditSection } from "@/components/grocy/page-templates";

import type { UserFormUser } from "./types";

export interface UserFormValues {
  username: string;
  first_name: string;
  last_name: string;
  change_password: boolean;
  /** `undefined` while the field is disabled (react-hook-form drops disabled values). */
  password?: string | undefined;
  password_confirm?: string | undefined;
}

/** Base64 of the UTF-8 password (legacy `btoa(String.fromCharCode(...TextEncoder))`). */
export function passwordBase64(password: string): string {
  return btoa(String.fromCharCode(...new TextEncoder().encode(password)));
}

/**
 * Form validation: username required; when the password fields are enabled (create mode, or
 * "Change password" ticked) the password is required and the confirmation must match.
 */
export function userFormSchema(mode: "create" | "edit"): z.ZodType<UserFormValues, UserFormValues> {
  return z
    .object({
      username: z.string(),
      first_name: z.string(),
      last_name: z.string(),
      change_password: z.boolean(),
      password: z.string().optional(),
      password_confirm: z.string().optional(),
    })
    .superRefine((values, issue) => {
      if (values.username.trim() === "") {
        issue.addIssue({ code: "custom", path: ["username"], message: "A username is required" });
      }
      if (mode === "create" || values.change_password) {
        if (!values.password) {
          issue.addIssue({ code: "custom", path: ["password"], message: "A password is required" });
        }
        if ((values.password ?? "") !== (values.password_confirm ?? "")) {
          issue.addIssue({
            code: "custom",
            path: ["password_confirm"],
            message: "Passwords do not match",
          });
        }
      }
    });
}

export function UserForm({
  user,
  changePassword,
}: {
  /** Absent: create mode (`/user/new`). */
  readonly user?: UserFormUser;
  /** `?changepw=true`: "Change password" ticked and the password focused. */
  readonly changePassword?: boolean;
}) {
  const router = useRouter();
  const mode = user ? "edit" : "create";
  const schema = useMemo(() => userFormSchema(mode), [mode]);
  const form = useGrocyForm<UserFormValues>({
    schema,
    defaultValues: {
      username: user?.username ?? "",
      first_name: user?.first_name ?? "",
      last_name: user?.last_name ?? "",
      change_password: mode === "edit" && changePassword === true,
      password: "",
      password_confirm: "",
    },
  });
  const passwordEnabled = form.watch("change_password") || mode === "create";

  // Legacy: ticking "Change password" focuses the password field.
  const firstRender = useRef(true);
  const changeTicked = form.watch("change_password");
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (changeTicked) setTimeout(() => form.setFocus("password"), 0);
  }, [changeTicked, form]);

  const save = async (values: UserFormValues) => {
    const password = mode === "create" || values.change_password ? (values.password ?? "") : "";
    const body = {
      username: values.username,
      first_name: values.first_name,
      last_name: values.last_name,
      password_base64: passwordBase64(password),
      // Keep the current picture (legacy cleared it on every save without a new file;
      // decision p5-02-user-form).
      ...(user?.picture_file_name ? { picture_file_name: user.picture_file_name } : {}),
    };
    if (user) {
      await api.PUT("/users/{userId}", {
        params: { path: { userId: user.id } },
        body,
      });
    } else {
      await api.POST("/users", { body });
    }
    router.push("/users");
  };

  return (
    <EditPage
      title={mode === "create" ? "Create user" : "Edit user"}
      back={{ fallbackHref: "/users" }}
    >
      <GrocyForm
        form={form}
        onSubmit={save}
        initialFocus={changePassword && mode === "edit" ? "password" : "username"}
        className="grid gap-4"
      >
        <EditSection>
          <TextField<UserFormValues> name="username" label="Username" required />
          <TextField<UserFormValues> name="first_name" label="First name" />
          <TextField<UserFormValues> name="last_name" label="Last name" />
        </EditSection>
        <EditSection title="Password">
          {mode === "edit" ? (
            <CheckboxField<UserFormValues> name="change_password" label="Change password" />
          ) : null}
          <TextField<UserFormValues>
            name="password"
            label="Password"
            type="password"
            autoComplete="new-password"
            required={passwordEnabled}
            disabled={!passwordEnabled}
          />
          <TextField<UserFormValues>
            name="password_confirm"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            required={passwordEnabled}
            disabled={!passwordEnabled}
          />
        </EditSection>
        {/* Slot: user picture upload (files API, release B1 / P2-18). */}
        <EditFooter cancelHref="/users">
          <SubmitButton>Save</SubmitButton>
        </EditFooter>
      </GrocyForm>
    </EditPage>
  );
}

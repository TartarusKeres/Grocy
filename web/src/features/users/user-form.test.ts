// Owner WP: P5-02
import { describe, expect, it } from "vitest";

import { passwordBase64, userFormSchema } from "./user-form";
import { listSearchValue } from "./search";

const base = {
  username: "anna",
  first_name: "",
  last_name: "",
  change_password: false,
  password: "",
  password_confirm: "",
};

function messages(mode: "create" | "edit", values: object): string[] {
  const result = userFormSchema(mode).safeParse({ ...base, ...values });
  return result.success ? [] : result.error.issues.map((i) => i.message);
}

describe("userFormSchema", () => {
  it("requires a username", () => {
    expect(messages("edit", { username: " " })).toEqual(["A username is required"]);
  });

  it("requires a matching password in create mode", () => {
    expect(messages("create", {})).toEqual(["A password is required"]);
    expect(messages("create", { password: "a", password_confirm: "b" })).toEqual([
      "Passwords do not match",
    ]);
    expect(messages("create", { password: "a", password_confirm: "a" })).toEqual([]);
  });

  it("ignores the disabled password fields in edit mode", () => {
    expect(messages("edit", { password: undefined, password_confirm: undefined })).toEqual([]);
    expect(messages("edit", { change_password: true })).toEqual(["A password is required"]);
  });
});

describe("passwordBase64", () => {
  it("encodes UTF-8 like legacy", () => {
    expect(passwordBase64("pässword")).toBe(Buffer.from("pässword", "utf8").toString("base64"));
    expect(passwordBase64("")).toBe("");
  });
});

describe("listSearchValue", () => {
  it("treats the legacy value all as no filter", () => {
    expect(listSearchValue("all")).toBe("");
    expect(listSearchValue("anna")).toBe("anna");
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

const processLogin = vi.fn<(u: string, p: string, r: boolean) => Promise<boolean>>();
const redirect = vi.fn((url: string): never => {
  throw new Error(`redirect:${url}`);
});

vi.mock("@/server/auth", () => ({ processLogin }));
vi.mock("next/navigation", () => ({ redirect }));

const { loginAction } = await import("./login-action");

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

describe("loginAction (LoginController::ProcessLogin)", () => {
  beforeEach(() => {
    processLogin.mockReset();
    redirect.mockClear();
  });

  it("redirects to / on valid credentials", async () => {
    processLogin.mockResolvedValue(true);
    await expect(loginAction(form({ username: "admin", password: "admin" }))).rejects.toThrow(
      "redirect:/",
    );
    expect(processLogin).toHaveBeenCalledWith("admin", "admin", false);
  });

  it("redirects to /login?invalid=true on wrong credentials", async () => {
    processLogin.mockResolvedValue(false);
    await expect(loginAction(form({ username: "admin", password: "x" }))).rejects.toThrow(
      "redirect:/login?invalid=true",
    );
  });

  it("passes remember_me=on and treats missing fields as empty", async () => {
    processLogin.mockResolvedValue(false);
    await expect(loginAction(form({ remember_me: "on" }))).rejects.toThrow();
    expect(processLogin).toHaveBeenCalledWith("", "", true);
  });
});

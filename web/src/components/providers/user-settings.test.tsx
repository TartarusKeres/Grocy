import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createUserSettingsStore,
  UserSettingsProvider,
  useUserSetting,
  type UserSettingsTransport,
} from "./user-settings";

function transport(fail = false): UserSettingsTransport & {
  save: ReturnType<typeof vi.fn>;
  remove: ReturnType<typeof vi.fn>;
} {
  const impl = () => (fail ? Promise.reject(new Error("501")) : Promise.resolve());
  return { save: vi.fn(impl), remove: vi.fn(impl) };
}

describe("createUserSettingsStore (SaveUserSetting / DeleteUserSetting)", () => {
  it("updates optimistically and sends PUT", async () => {
    const t = transport();
    const store = createUserSettingsStore({ night_mode: "off" }, t);
    const listener = vi.fn();
    store.subscribe(listener);
    await store.save("night_mode", "on");
    expect(store.getSnapshot().night_mode).toBe("on");
    expect(listener).toHaveBeenCalledTimes(1);
    expect(t.save).toHaveBeenCalledWith("night_mode", "on");
  });

  it("skips unchanged values unless forced", async () => {
    const t = transport();
    const store = createUserSettingsStore({ a: "1" }, t);
    await store.save("a", "1");
    expect(t.save).not.toHaveBeenCalled();
    await store.save("a", "1", { force: true });
    expect(t.save).toHaveBeenCalledTimes(1);
  });

  it("keeps the local value when the request fails, like legacy", async () => {
    const onError = vi.fn();
    const store = createUserSettingsStore({ a: "1" }, transport(true), onError);
    await store.save("a", "2");
    expect(store.getSnapshot().a).toBe("2");
    expect(onError).toHaveBeenCalledWith(expect.any(Error), "a");
  });

  it("removes a key and sends DELETE", async () => {
    const t = transport();
    const store = createUserSettingsStore({ a: "1" }, t);
    await store.remove("a");
    expect(store.getSnapshot()).toEqual({});
    expect(t.remove).toHaveBeenCalledWith("a");
  });
});

function Probe() {
  const [value, setValue] = useUserSetting("night_mode");
  return (
    <button type="button" onClick={() => void setValue("on")}>
      {String(value)}
    </button>
  );
}

describe("useUserSetting", () => {
  afterEach(cleanup);

  it("re-renders consumers on change", async () => {
    render(
      <UserSettingsProvider initial={{ night_mode: "off" }} transport={transport()}>
        <Probe />
      </UserSettingsProvider>,
    );
    expect(screen.getByRole("button").textContent).toBe("off");
    await act(async () => {
      screen.getByRole("button").click();
    });
    expect(screen.getByRole("button").textContent).toBe("on");
  });
});

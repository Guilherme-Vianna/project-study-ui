import { beforeEach, describe, expect, it, vi } from "vitest";
import { REJECTED_SESSION_PATH } from "@/lib/routes";
import { AppError } from "@/server/errors";

const { api, refresh, getSessionUser, RedirectSignal } = vi.hoisted(() => ({
  api: { createInvite: vi.fn(), revokeInvite: vi.fn(), acceptInvite: vi.fn(), removeStudent: vi.fn() },
  refresh: vi.fn(),
  getSessionUser: vi.fn(),
  RedirectSignal: class RedirectSignal extends Error {
    constructor(readonly url: string) {
      super(url);
    }
  },
}));

vi.mock("next/cache", () => ({ refresh }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new RedirectSignal(url);
  },
}));
vi.mock("@/features/enrollments/server/service", () => api);
vi.mock("@/server/auth/session", () => ({ getSessionUser }));

const { createInviteAction, removeStudentAction, revokeInviteAction } = await import("./actions");

function validity(value: string) {
  const data = new FormData();
  data.set("validity", value);
  return data;
}

async function redirectOf(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    if (error instanceof RedirectSignal) return error.url;
    throw error;
  }
  return null;
}

describe("invite actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getSessionUser.mockResolvedValue({ uid: "u1" });
  });

  it("creates an invite valid for the chosen days and refreshes the page", async () => {
    api.createInvite.mockResolvedValue({ token: "tok" });
    const before = Date.now();
    const state = await createInviteAction({ token: null, error: null }, validity("7"));

    expect(state).toEqual({ token: "tok", error: null });
    const expiresAt = Date.parse(api.createInvite.mock.calls[0][0]);
    expect(expiresAt - before).toBeGreaterThanOrEqual(7 * 86_400_000 - 1000);
    expect(refresh).toHaveBeenCalled();
  });

  it("explains a student that is no longer in the class", async () => {
    api.removeStudent.mockRejectedValue(new AppError(404, "not_found"));
    expect(await removeStudentAction("s1")).toEqual({ ok: false, error: expect.stringMatching(/já não está/) });
  });

  it("redirects to login when the session expired", async () => {
    getSessionUser.mockResolvedValue(null);
    expect(await redirectOf(revokeInviteAction("i1"))).toBe(REJECTED_SESSION_PATH);
  });
});

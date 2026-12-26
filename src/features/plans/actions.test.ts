import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/server/errors";
import type { PlanDraft } from "./model";

const { api, refresh, getSessionUser, RedirectSignal } = vi.hoisted(() => ({
  api: { createPlan: vi.fn(), replacePlan: vi.fn(), deletePlan: vi.fn(), assignPlan: vi.fn(), endAssignment: vi.fn() },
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
vi.mock("@/features/plans/server/service", () => api);
vi.mock("@/server/auth/session", () => ({ getSessionUser }));

const { deletePlanAction, savePlanAction } = await import("./actions");

const plan: PlanDraft = { title: "ENEM", description: "", subjects: [] };

async function redirectOf(promise: Promise<unknown>) {
  try {
    return { value: await promise };
  } catch (error) {
    if (error instanceof RedirectSignal) return { redirect: error.url };
    throw error;
  }
}

describe("plan actions", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getSessionUser.mockResolvedValue({ uid: "u1" });
  });

  it("creates a plan and opens it", async () => {
    api.createPlan.mockResolvedValue({ id: "p1" });
    expect((await redirectOf(savePlanAction(null, plan))).redirect).toBe("/planos/p1?salvo=criado");
  });

  it("explains why an assigned plan cannot be deleted", async () => {
    api.deletePlan.mockRejectedValue(new AppError(409, "in_use"));
    expect(await deletePlanAction("p1")).toEqual({ ok: false, error: expect.stringMatching(/Edite o plano/) });
  });
});

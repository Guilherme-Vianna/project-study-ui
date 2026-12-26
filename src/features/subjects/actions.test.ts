import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/server/errors";

const { api, refresh, getSessionUser } = vi.hoisted(() => ({
  api: { createSubject: vi.fn(), updateSubject: vi.fn(), deleteSubject: vi.fn() },
  refresh: vi.fn(),
  getSessionUser: vi.fn(),
}));

vi.mock("next/cache", () => ({ refresh }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));
vi.mock("@/features/subjects/server/service", () => api);
vi.mock("@/server/auth/session", () => ({ getSessionUser }));

const { saveSubjectAction } = await import("./actions");

describe("subject actions", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getSessionUser.mockResolvedValue({ uid: "u1" });
  });

  it("shows a duplicate name next to the field", async () => {
    api.createSubject.mockRejectedValue(new AppError(409, "name_taken"));
    const result = await saveSubjectAction(null, { name: "Inglês", description: "" });
    expect(result).toMatchObject({ ok: false, fieldErrors: { name: expect.stringMatching(/já tem um assunto/) } });
  });
});

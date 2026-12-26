import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/server/errors";
import { emptyDraft, emptyQuestion, type ExerciseDraft } from "./model";

const { api, refresh, getSessionUser, RedirectSignal } = vi.hoisted(() => ({
  api: { createExercise: vi.fn(), replaceExercise: vi.fn(), deleteExercise: vi.fn() },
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
vi.mock("@/features/exercises/server/service", () => api);
vi.mock("@/server/auth/session", () => ({ getSessionUser }));

const { saveExerciseAction } = await import("./actions");

function openAnswer(): ExerciseDraft {
  return { ...emptyDraft(), title: "Explique a Revolução Francesa", questions: [emptyQuestion("open_answer")] };
}

async function save(id: string | null, draft: ExerciseDraft) {
  try {
    return { result: await saveExerciseAction(id, draft) };
  } catch (error) {
    if (error instanceof RedirectSignal) return { redirect: error.url };
    throw error;
  }
}

describe("exercise actions", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getSessionUser.mockResolvedValue({ uid: "u1" });
  });

  it("creates an exercise and returns to the list", async () => {
    api.createExercise.mockResolvedValue({ id: "e9" });
    const outcome = await save(null, openAnswer());
    expect(api.createExercise).toHaveBeenCalledWith(expect.objectContaining({ questions: [{ type: "open_answer", statement: null, expectedAnswer: null, options: [] }] }));
    expect(outcome.redirect).toBe("/exercicios?salvo=criado");
  });

  it("returns the created exercise when asked to stay on the page", async () => {
    api.createExercise.mockResolvedValue({
      id: "e9",
      title: "T",
      estimatedHours: 1,
      subjects: [],
      questions: [{ type: "open_answer" }, { type: "multiple_choice" }],
    });
    const result = await saveExerciseAction(null, openAnswer(), { stay: true });
    expect(result).toEqual({
      ok: true,
      exercise: { id: "e9", title: "T", types: ["multiple_choice", "open_answer"], questionCount: 2, estimatedHours: 1, subjects: [] },
    });
    expect(refresh).toHaveBeenCalled();
  });

  it("explains removed subjects", async () => {
    api.createExercise.mockRejectedValue(new AppError(422, "unknown_subjects"));
    const outcome = await save(null, openAnswer());
    expect(outcome.result).toMatchObject({ errors: { subjects: expect.stringMatching(/excluído/) } });
  });
});

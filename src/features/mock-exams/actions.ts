"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createMockExam, deleteMockExam, replaceMockExam } from "@/features/mock-exams/server/service";
import { MOCK_EXAMS_PATH } from "@/lib/routes";
import { failureMessage, requireSession } from "@/server/auth/require-session";
import { AppError } from "@/server/errors";
import {
  hasMockExamErrors,
  toMockExamPayload,
  validateMockExam,
  type MockExamDraft,
  type MockExamErrors,
  type MockExamOption,
} from "./model";

export type SaveMockExamResult =
  | { ok: true; mockExam: MockExamOption }
  | { ok: false; errors: MockExamErrors; formError: string | null };
export type DeleteMockExamResult = { ok: true } | { ok: false; error: string };

const GONE = "Este simulado não existe mais. Volte para a lista e atualize a página.";

/** With `stay`, returns the saved exam instead of opening its page: the learning path editor creates exams in a modal. */
export async function saveMockExamAction(
  mockExamId: string | null,
  draft: MockExamDraft,
  { stay = false }: { stay?: boolean } = {},
): Promise<SaveMockExamResult> {
  await requireSession();
  const errors = validateMockExam(draft);
  if (hasMockExamErrors(errors)) return { ok: false, errors, formError: "Revise os campos destacados." };
  const payload = toMockExamPayload(draft);
  let saved;
  try {
    saved = mockExamId ? await replaceMockExam(mockExamId, payload) : await createMockExam(payload);
  } catch (error) {
    if (error instanceof AppError && error.code === "unknown_exercises") {
      return { ok: false, errors: { exercises: "Algum exercício escolhido foi excluído. Revise a lista." }, formError: null };
    }
    const fallback = "Não foi possível salvar agora. Seus dados continuam aqui; tente de novo.";
    return { ok: false, errors: {}, formError: failureMessage(error, { 404: GONE }, fallback) };
  }
  if (stay) {
    refresh();
    const { title, minimumScore, exerciseIds } = payload;
    return { ok: true, mockExam: { id: saved.id, title, minimumScore, exerciseCount: exerciseIds.length } };
  }
  redirect(`${MOCK_EXAMS_PATH}/${saved.id}?salvo=${mockExamId ? "editado" : "criado"}`);
}

export async function deleteMockExamAction(mockExamId: string): Promise<DeleteMockExamResult> {
  await requireSession();
  try {
    await deleteMockExam(mockExamId);
  } catch (error) {
    const messages = { 404: GONE, 409: "Este simulado está em uma trilha. Tire o simulado da trilha antes de excluir." };
    return { ok: false, error: failureMessage(error, messages, "Não foi possível excluir agora. Tente de novo em instantes.") };
  }
  redirect(MOCK_EXAMS_PATH);
}

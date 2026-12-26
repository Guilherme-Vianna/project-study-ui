"use server";

import { redirect } from "next/navigation";
import { createLearningPath, deleteLearningPath, replaceLearningPath } from "@/features/learning-paths/server/service";
import { LEARNING_PATHS_PATH } from "@/lib/routes";
import { failureMessage, requireSession } from "@/server/auth/require-session";
import { AppError } from "@/server/errors";
import {
  hasLearningPathErrors,
  toLearningPathPayload,
  validateLearningPath,
  type LearningPathDraft,
  type LearningPathErrors,
} from "./model";

export type SaveLearningPathResult = { ok: false; errors: LearningPathErrors; formError: string | null };
export type DeleteLearningPathResult = { ok: true } | { ok: false; error: string };

const GONE = "Esta trilha não existe mais. Volte para a lista e atualize a página.";

function saveFailure(error: unknown): SaveLearningPathResult {
  if (error instanceof AppError && error.status === 422) {
    if (error.code === "unknown_subjects") {
      return { ok: false, errors: { subject: "O assunto escolhido foi excluído. Escolha outro." }, formError: null };
    }
    if (error.code === "unknown_steps") {
      return { ok: false, errors: {}, formError: "Esta trilha mudou em outra aba. Atualize a página antes de salvar." };
    }
    if (error.code === "unknown_exercises" || error.code === "unknown_mock_exams") {
      const formError = "Algum exercício ou simulado escolhido foi excluído. Atualize a página e revise as etapas.";
      return { ok: false, errors: {}, formError };
    }
  }
  const fallback = "Não foi possível salvar agora. Seus dados continuam aqui; tente de novo.";
  return { ok: false, errors: {}, formError: failureMessage(error, { 404: GONE }, fallback) };
}

export async function saveLearningPathAction(pathId: string | null, draft: LearningPathDraft): Promise<SaveLearningPathResult> {
  await requireSession();
  const errors = validateLearningPath(draft);
  if (hasLearningPathErrors(errors)) return { ok: false, errors, formError: "Revise os campos destacados." };
  const payload = toLearningPathPayload(draft);
  let saved;
  try {
    saved = pathId ? await replaceLearningPath(pathId, payload) : await createLearningPath(payload);
  } catch (error) {
    return saveFailure(error);
  }
  redirect(`${LEARNING_PATHS_PATH}/${saved.id}?salvo=${pathId ? "editado" : "criado"}`);
}

export async function deleteLearningPathAction(pathId: string): Promise<DeleteLearningPathResult> {
  await requireSession();
  try {
    await deleteLearningPath(pathId);
  } catch (error) {
    return { ok: false, error: failureMessage(error, { 404: GONE }, "Não foi possível excluir agora. Tente de novo em instantes.") };
  }
  redirect(LEARNING_PATHS_PATH);
}

"use server";

import { redirect } from "next/navigation";
import { createLearningPath, deleteLearningPath, replaceLearningPath } from "@/features/learning-paths/server/service";
import { importLearningPath } from "@/features/learning-paths/server/transfer";
import { LEARNING_PATHS_PATH } from "@/lib/routes";
import { failureMessage, requireSession } from "@/server/auth/require-session";
import { AppError } from "@/server/errors";
import {
  hasLearningPathErrors,
  PATH_FILE_BYTES,
  PATH_FILE_TOO_LARGE,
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

function importFailure(error: unknown) {
  if (error instanceof AppError && error.code === "invalid_input") {
    const path = error.issues[0]?.path ?? [];
    if (path.length === 0 || path[0] === "format") return "Este arquivo não é uma trilha exportada daqui. Escolha outro arquivo.";
    if (path[0] === "version") return "Este arquivo veio de uma versão diferente do sistema. Exporte a trilha de novo.";
    const field = path.map((key) => (typeof key === "number" ? `[${key}]` : `.${String(key)}`)).join("").slice(1);
    return `O arquivo tem um valor ausente ou inválido em “${field}”. Corrija e importe de novo.`;
  }
  return failureMessage(error, { 403: "Só professores podem importar trilhas." }, "Não foi possível importar agora. Nada foi criado; tente de novo.");
}

/** Only returns when it fails; on success it opens the new path. */
export async function importLearningPathAction(data: FormData): Promise<{ error: string }> {
  await requireSession();
  const file = data.get("file");
  if (!(file instanceof File)) return { error: "Escolha um arquivo JSON." };
  if (file.size > PATH_FILE_BYTES) return { error: PATH_FILE_TOO_LARGE };
  let content: unknown;
  try {
    content = JSON.parse((await file.text()).replace(/^\uFEFF/, ""));
  } catch {
    return { error: "Este arquivo não é um JSON válido. Exporte a trilha de novo e tente outra vez." };
  }
  let saved;
  try {
    saved = await importLearningPath(content);
  } catch (error) {
    return { error: importFailure(error) };
  }
  redirect(`${LEARNING_PATHS_PATH}/${saved.id}?salvo=importado`);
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

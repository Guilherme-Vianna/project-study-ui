"use server";

import { refresh } from "next/cache";
import { AppError } from "@/server/errors";
import { createSubject, deleteSubject, updateSubject } from "@/features/subjects/server/service";
import { redirectIfSignedOut, requireSession } from "@/server/auth/require-session";
import { duplicateNameMessage, toSubjectPayload, validateSubject, type SubjectFieldErrors, type SubjectValues } from "./validation";

export type SaveSubjectResult =
  | { ok: true; subject: { id: string; name: string } }
  | { ok: false; fieldErrors: SubjectFieldErrors; formError: string | null };
export type DeleteSubjectResult = { ok: true } | { ok: false; error: string };

const UNAVAILABLE = "Não foi possível salvar agora. Seus dados continuam aqui; tente de novo em instantes.";

export async function saveSubjectAction(subjectId: string | null, values: SubjectValues): Promise<SaveSubjectResult> {
  await requireSession();
  const fieldErrors = validateSubject(values);
  if (Object.keys(fieldErrors).length) return { ok: false, fieldErrors, formError: null };

  const payload = toSubjectPayload(values);
  let saved;
  try {
    saved = subjectId ? await updateSubject(subjectId, payload) : await createSubject(payload);
  } catch (error) {
    redirectIfSignedOut(error);
    if (error instanceof AppError) {
      if (error.status === 409) return { ok: false, fieldErrors: { name: duplicateNameMessage(payload.name) }, formError: null };
      if (error.status === 404) {
        return { ok: false, fieldErrors: {}, formError: "Este assunto não existe mais. Feche e atualize a página." };
      }
      if (error.status === 403) {
        return { ok: false, fieldErrors: {}, formError: "Só professores podem cadastrar assuntos." };
      }
    }
    return { ok: false, fieldErrors: {}, formError: UNAVAILABLE };
  }
  refresh();
  return { ok: true, subject: { id: saved.id, name: saved.name } };
}

export async function deleteSubjectAction(subjectId: string): Promise<DeleteSubjectResult> {
  await requireSession();
  try {
    await deleteSubject(subjectId);
  } catch (error) {
    redirectIfSignedOut(error);
    if (error instanceof AppError) {
      if (error.status === 409) {
        return {
          ok: false,
          error: "Este assunto está em um plano de estudo ou em uma trilha. Tire o assunto de lá antes de excluir.",
        };
      }
      if (error.status === 404) return { ok: false, error: "Este assunto já foi excluído. Atualize a página." };
    }
    return { ok: false, error: "Não foi possível excluir agora. Tente de novo em instantes." };
  }
  refresh();
  return { ok: true };
}

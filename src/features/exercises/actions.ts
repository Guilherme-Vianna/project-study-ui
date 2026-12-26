"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { AppError } from "@/server/errors";
import { createExercise, deleteExercise, replaceExercise } from "@/features/exercises/server/service";
import { EXERCISES_PATH } from "@/lib/routes";
import { redirectIfSignedOut, requireSession } from "@/server/auth/require-session";
import { questionTypes, toExercisePayload, type ExerciseDraft, type ExerciseType } from "./model";
import { hasErrors, validateExercise, type ExerciseErrors } from "./validation";

export type SavedExercise = {
  id: string;
  title: string;
  types: ExerciseType[];
  questionCount: number;
  estimatedHours: number | null;
  subjects: { id: string; name: string }[];
};
export type SaveExerciseResult =
  | { ok: true; exercise: SavedExercise }
  | { ok: false; errors: ExerciseErrors; formError: string | null };
export type DeleteExerciseResult = { ok: true } | { ok: false; error: string };

function saveFailure(error: unknown): SaveExerciseResult {
  redirectIfSignedOut(error);
  if (error instanceof AppError) {
    if (error.status === 404) {
      return { ok: false, errors: {}, formError: "Este exercício não existe mais. Volte para a lista e atualize." };
    }
    if (error.status === 422) {
      if (error.code === "unknown_subjects") {
        return { ok: false, errors: { subjects: "Algum assunto escolhido foi excluído. Revise os assuntos." }, formError: null };
      }
      if (error.code === "unknown_skills") {
        return { ok: false, errors: { skills: "Alguma habilidade escolhida foi excluída. Revise as habilidades." }, formError: null };
      }
      if (error.code === "unknown_images") {
        return { ok: false, errors: { images: "Alguma imagem não está mais disponível. Envie de novo." }, formError: null };
      }
      return { ok: false, errors: {}, formError: "Alguns dados não foram aceitos. Revise o exercício e tente de novo." };
    }
    if (error.status === 403) return { ok: false, errors: {}, formError: "Só professores podem cadastrar exercícios." };
  }
  return { ok: false, errors: {}, formError: "Não foi possível salvar agora. Seus dados continuam aqui; tente de novo." };
}

export async function saveExerciseAction(
  exerciseId: string | null,
  draft: ExerciseDraft,
  { stay = false }: { stay?: boolean } = {},
): Promise<SaveExerciseResult> {
  await requireSession();
  const errors = validateExercise(draft);
  if (hasErrors(errors)) return { ok: false, errors, formError: "Revise os campos destacados." };

  const payload = toExercisePayload(draft);
  let saved;
  try {
    saved = exerciseId ? await replaceExercise(exerciseId, payload) : await createExercise(payload);
  } catch (error) {
    return saveFailure(error);
  }
  if (stay) {
    refresh();
    return {
      ok: true,
      exercise: {
        id: saved.id,
        title: saved.title,
        types: questionTypes(saved.questions),
        questionCount: saved.questions.length,
        estimatedHours: saved.estimatedHours,
        subjects: saved.subjects,
      },
    };
  }
  redirect(`${EXERCISES_PATH}?salvo=${exerciseId ? "editado" : "criado"}`);
}

export async function deleteExerciseAction(exerciseId: string): Promise<DeleteExerciseResult> {
  await requireSession();
  try {
    await deleteExercise(exerciseId);
  } catch (error) {
    redirectIfSignedOut(error);
    if (error instanceof AppError) {
      if (error.status === 409) {
        return {
          ok: false,
          error: "Seus alunos já responderam este exercício, por isso ele não pode ser excluído. Você ainda pode editá-lo.",
        };
      }
      if (error.status === 404) return { ok: false, error: "Este exercício já foi excluído. Atualize a página." };
    }
    return { ok: false, error: "Não foi possível excluir agora. Tente de novo em instantes." };
  }
  refresh();
  return { ok: true };
}

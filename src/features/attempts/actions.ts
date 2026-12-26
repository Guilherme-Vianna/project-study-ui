"use server";

import { refresh } from "next/cache";
import { reviewAttempt, submitAttempt } from "@/features/attempts/server/service";
import { submitPackageAttempt } from "@/features/packages/server/service";
import { AppError } from "@/server/errors";
import { failureMessage, redirectIfSignedOut, requireSession } from "@/server/auth/require-session";
import {
  FEEDBACK_LIMIT,
  hasAttemptErrors,
  toAttemptPayload,
  validateAttempt,
  type AttemptDraft,
  type AttemptErrors,
  type AttemptQuestion,
  type AttemptTarget,
  type ReviewStatus,
} from "./model";

export type SubmitAttemptResult = { ok: true } | { ok: false; errors: AttemptErrors; formError: string | null };
export type ReviewResult = { ok: true } | { ok: false; error: string };

export async function submitAttemptAction(
  target: AttemptTarget,
  exerciseId: string,
  exercise: { questions: AttemptQuestion[]; estimatedHours: number | null },
  draft: AttemptDraft,
): Promise<SubmitAttemptResult> {
  await requireSession();
  const errors = validateAttempt(draft, exercise);
  if (hasAttemptErrors(errors)) return { ok: false, errors, formError: "Revise as questões destacadas." };
  const payload = toAttemptPayload(draft, exercise.questions);
  try {
    if (target.packageId) await submitPackageAttempt(target.packageId, exerciseId, payload);
    else await submitAttempt(exerciseId, payload);
  } catch (error) {
    redirectIfSignedOut(error);
    if (error instanceof AppError) {
      if (error.status === 409) {
        return { ok: false, errors: {}, formError: "Você já respondeu este exercício. Veja o resultado abaixo." };
      }
      if (error.status === 404) {
        return { ok: false, errors: {}, formError: target.packageId ? "Este exercício não está mais liberado para você. Volte para os pacotes." : "Este exercício não está mais no seu plano. Volte para a lista de exercícios." };
      }
      if (error.code === "hours_required") {
        return { ok: false, errors: { hours: "Informe quanto tempo você estudou." }, formError: null };
      }
      if (error.code === "exercise_changed") {
        return { ok: false, errors: {}, formError: "O professor alterou este exercício. Atualize a página e responda de novo." };
      }
      if (error.status === 422) return { ok: false, errors: {}, formError: "Sua resposta não foi aceita. Revise e tente de novo." };
    }
    return { ok: false, errors: {}, formError: "Não foi possível enviar agora. Sua resposta continua aqui; tente de novo." };
  }
  refresh();
  return { ok: true };
}

export async function reviewAttemptAction(attemptId: string, status: ReviewStatus, feedback: string): Promise<ReviewResult> {
  await requireSession();
  const trimmed = feedback.trim();
  if (trimmed.length > FEEDBACK_LIMIT) return { ok: false, error: `O comentário pode ter até ${FEEDBACK_LIMIT} caracteres.` };
  try {
    await reviewAttempt(attemptId, status, trimmed || null);
  } catch (error) {
    return {
      ok: false,
      error: failureMessage(
        error,
        {
          404: "Esta resposta não está mais disponível. Volte para a lista.",
          422: "A correção não foi aceita. Revise o comentário e tente de novo.",
        },
        "Não foi possível salvar a correção agora. Seu comentário continua aqui; tente de novo.",
      ),
    };
  }
  refresh();
  return { ok: true };
}

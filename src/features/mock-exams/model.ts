export const MOCK_EXAM_LIMITS = { title: 200, description: 5000, exercises: 100, score: { min: 1, max: 100 } };

export type MockExamDraft = { title: string; description: string; minimumScore: string; exerciseIds: string[] };

export type MockExamPayload = { title: string; description: string | null; minimumScore: number | null; exerciseIds: string[] };

export type MockExamErrors = { title?: string; description?: string; minimumScore?: string; exercises?: string };

export type MockExamOption = { id: string; title: string; minimumScore: number | null; exerciseCount: number };

export function emptyMockExamDraft(): MockExamDraft {
  return { title: "", description: "", minimumScore: "", exerciseIds: [] };
}

export function hasMockExamErrors(errors: MockExamErrors) {
  return Object.values(errors).some(Boolean);
}

/** `null` means no minimum score; `undefined` means the text is not a valid one. */
export function parseMinimumScore(value: string): number | null | undefined {
  const text = value.trim().replace(/\s*%$/, "");
  if (!text) return null;
  const score = /^\d{1,3}$/.test(text) ? Number(text) : 0;
  return score >= MOCK_EXAM_LIMITS.score.min && score <= MOCK_EXAM_LIMITS.score.max ? score : undefined;
}

export function validateMockExam(draft: MockExamDraft): MockExamErrors {
  const errors: MockExamErrors = {};
  const title = draft.title.trim();
  if (!title) errors.title = "Dê um nome ao simulado.";
  else if (title.length > MOCK_EXAM_LIMITS.title) errors.title = `Use até ${MOCK_EXAM_LIMITS.title} caracteres.`;
  if (draft.description.trim().length > MOCK_EXAM_LIMITS.description) {
    errors.description = `Use até ${MOCK_EXAM_LIMITS.description} caracteres.`;
  }
  if (parseMinimumScore(draft.minimumScore) === undefined) errors.minimumScore = "Informe um número inteiro de 1 a 100.";
  if (draft.exerciseIds.length === 0) errors.exercises = "Escolha pelo menos um exercício.";
  else if (draft.exerciseIds.length > MOCK_EXAM_LIMITS.exercises) errors.exercises = `Use até ${MOCK_EXAM_LIMITS.exercises} exercícios.`;
  return errors;
}

export function toMockExamPayload(draft: MockExamDraft): MockExamPayload {
  return {
    title: draft.title.trim(),
    description: draft.description.trim() || null,
    minimumScore: parseMinimumScore(draft.minimumScore) ?? null,
    exerciseIds: [...new Set(draft.exerciseIds)],
  };
}

export function minimumScoreLabel(score: number | null) {
  return score === null ? "Sem nota mínima" : `Nota mínima ${score}%`;
}

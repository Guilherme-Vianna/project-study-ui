import type { MockExamDraft, MockExamOption } from "./model";
import type { MockExam } from "./types";

export function draftFromMockExam(exam: MockExam): MockExamDraft {
  return {
    title: exam.title,
    description: exam.description ?? "",
    minimumScore: exam.minimumScore === null ? "" : String(exam.minimumScore),
    exerciseIds: exam.exercises.map(({ id }) => id),
  };
}

export function toMockExamOptions(exams: MockExam[]): MockExamOption[] {
  return exams
    .map(({ id, title, minimumScore, exercises }) => ({ id, title, minimumScore, exerciseCount: exercises.length }))
    .sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
}

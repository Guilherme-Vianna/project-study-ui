import type { ExerciseSummary } from "@/features/exercises/types";

export type MockExam = {
  id: string;
  title: string;
  description: string | null;
  /** Percentage from 1 to 100; `null` when the exam has no minimum score. */
  minimumScore: number | null;
  exercises: ExerciseSummary[];
  /** Learning paths with a step that uses this exam. */
  paths: { id: string; title: string }[];
  createdAt: string;
  updatedAt: string;
};

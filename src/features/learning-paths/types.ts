import type { ExerciseSummary } from "@/features/exercises/types";

export type StepLink = { id: string; title: string | null; url: string };

export type LearningPathStep =
  | { id: string; kind: "theory"; title: string; content: string | null; links: StepLink[] }
  | { id: string; kind: "exercises"; title: string; exercises: ExerciseSummary[] }
  | { id: string; kind: "mock_exam"; mockExam: { id: string; title: string; minimumScore: number | null; exerciseCount: number } };

export type LearningPath = {
  id: string;
  title: string;
  description: string | null;
  subject: { id: string; name: string };
  steps: LearningPathStep[];
  createdAt: string;
  updatedAt: string;
};

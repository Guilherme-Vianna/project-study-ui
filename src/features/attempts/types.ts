import type { ReviewStatus } from "./model";
import type { ExerciseType } from "@/features/exercises/model";
import type { ImageRead } from "@/features/exercises/types";
import type { SkillSummary } from "@/features/skills/types";

export type StudentQuestion = {
  id: string;
  position: number;
  type: ExerciseType;
  statement: string | null;
  options: { id: string; position: number; text: string | null; image: ImageRead | null }[];
};

export type StudentExercise = {
  id: string;
  title: string;
  statement: string | null;
  estimatedHours: number | null;
  subjects: { id: string; name: string }[];
  skills: SkillSummary[];
  images: { placement: "statement" | "attachment"; position: number; image: ImageRead }[];
  questions: StudentQuestion[];
};

export type StudentExerciseEntry = {
  exercise: StudentExercise;
  attemptsCount: number;
  lastAttemptAt: string | null;
  locked: boolean;
};

export type AttemptAnswer = {
  questionId: string;
  position: number;
  questionType: ExerciseType;
  answerText: string | null;
  selectedOptionIds: string[];
  correctOptionIds: string[];
  isCorrect: boolean | null;
};

export type Attempt = {
  id: string;
  assignmentId: string | null;
  packageId: string | null;
  studentId: string;
  exerciseId: string;
  singleAttempt: boolean;
  isCorrect: boolean | null;
  answers: AttemptAnswer[];
  hours: number;
  submittedAt: string;
  reviewStatus: ReviewStatus;
  feedback: string | null;
  reviewedAt: string | null;
};

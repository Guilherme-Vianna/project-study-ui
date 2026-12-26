import type { ExerciseType, ImagePlacement } from "./model";
import type { SkillSummary } from "@/features/skills/types";

export type ImageRead = {
  id: string;
  objectName: string;
  contentType: string;
  sizeBytes: number;
  originalFilename: string | null;
  createdAt: string;
  url: string | null;
};

export type ExerciseOption = {
  id: string;
  position: number;
  text: string | null;
  isCorrect: boolean;
  image: ImageRead | null;
};

export type ExerciseQuestion = {
  id: string;
  position: number;
  type: ExerciseType;
  statement: string | null;
  expectedAnswer: string | null;
  options: ExerciseOption[];
};

export type ExerciseSummary = {
  id: string;
  title: string;
  estimatedHours: number | null;
  questionCount: number;
  subjects: { id: string; name: string }[];
};

export type Exercise = {
  id: string;
  title: string;
  statement: string | null;
  estimatedHours: number | null;
  subjects: { id: string; name: string }[];
  skills: SkillSummary[];
  images: { placement: ImagePlacement; position: number; image: ImageRead }[];
  questions: ExerciseQuestion[];
  createdAt: string;
  updatedAt: string;
};

import type { StudentExerciseEntry } from "@/features/attempts/types";
import type { ExerciseSummary } from "@/features/exercises/types";

export type PackageRelease = {
  studentId: string;
  firstName: string | null;
  lastName: string | null;
  releasedAt: string;
};

export type ExercisePackage = {
  id: string;
  title: string;
  description: string | null;
  exercises: ExerciseSummary[];
  releases: PackageRelease[];
  createdAt: string;
  updatedAt: string;
};

export type StudentPackageSummary = {
  id: string;
  teacherId: string;
  title: string;
  description: string | null;
  releasedAt: string;
  exerciseCount: number;
  attemptedExercises: number;
};

export type StudentPackage = {
  id: string;
  teacherId: string;
  title: string;
  description: string | null;
  releasedAt: string;
  exercises: StudentExerciseEntry[];
};

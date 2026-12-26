import type { Exercise } from "@/features/exercises/types";
import type { ExercisePackage } from "@/features/packages/types";
import { questionTypes } from "@/features/exercises/model";
import type { PackageDraft } from "./model";

export function toPackageExerciseOptions(exercises: Exercise[]) {
  return exercises
    .map((exercise) => ({
      id: exercise.id,
      title: exercise.title,
      types: questionTypes(exercise.questions),
      questionCount: exercise.questions.length,
      subjects: exercise.subjects,
    }))
    .sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
}

export function draftFromPackage(item: ExercisePackage): PackageDraft {
  return {
    title: item.title,
    description: item.description ?? "",
    exerciseIds: item.exercises.map((exercise) => exercise.id),
  };
}

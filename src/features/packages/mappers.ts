import type { ExercisePackage } from "@/features/packages/types";
import type { PackageDraft } from "./model";

export function draftFromPackage(item: ExercisePackage): PackageDraft {
  return {
    title: item.title,
    description: item.description ?? "",
    exerciseIds: item.exercises.map((exercise) => exercise.id),
  };
}

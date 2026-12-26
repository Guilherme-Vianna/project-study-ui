import "server-only";
import type { Exercise } from "@/features/exercises/types";
import type { StudyPlan } from "@/features/plans/types";
import type { Subject } from "@/features/subjects/types";
import { hoursToInput, type ExerciseOption, type PlanDraft, type SubjectOption } from "./model";

export function toSubjectOptions(subjects: Subject[]): SubjectOption[] {
  return subjects.map(({ id, name }) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export function toExerciseOptions(exercises: Exercise[]): ExerciseOption[] {
  return exercises.map(({ id, title, subjects }) => ({ id, title, subjects }));
}

export function planToDraft(plan: StudyPlan): PlanDraft {
  return {
    title: plan.title,
    description: plan.description ?? "",
    subjects: plan.subjects.map((item) => ({
      subjectId: item.subject.id,
      weeklyHours: hoursToInput(item.weeklyHours),
      weekdays: item.weekdays,
    })),
  };
}

import "server-only";
import { and, eq, inArray, type SQL } from "drizzle-orm";
import type { StudentExercise } from "@/features/attempts/types";
import { db } from "@/server/db/client";
import { exerciseImages, exerciseOptions, exerciseQuestions, exercises, exerciseSkills, exerciseSubjects } from "@/server/db/schema";
import { toImage } from "@/features/images/server/service";
import type { Exercise, ExerciseSummary } from "../types";

/** Everything an exercise shows, in display order; reused by packages, which nest exercises. */
export const exerciseParts = {
  questions: {
    orderBy: exerciseQuestions.position,
    with: { options: { orderBy: exerciseOptions.position, with: { image: true } } },
  },
  subjects: { orderBy: exerciseSubjects.id, with: { subject: true } },
  skills: { orderBy: exerciseSkills.id, with: { skill: { with: { group: true } } } },
  images: { orderBy: exerciseImages.position, with: { image: true } },
} as const;

export function loadExercises(where: SQL | undefined) {
  return db().query.exercises.findMany({ where, with: exerciseParts, orderBy: exercises.id });
}

export type ExerciseAggregate = Awaited<ReturnType<typeof loadExercises>>[number];

export function isSingleAttempt({ questions }: Pick<ExerciseAggregate, "questions">) {
  return questions.some(({ type }) => type === "multiple_choice");
}

function toSubjects(exercise: ExerciseAggregate) {
  return exercise.subjects.map(({ subject }) => ({ id: subject.id, name: subject.name }));
}

function sharedFields(exercise: ExerciseAggregate) {
  return {
    id: exercise.id,
    title: exercise.title,
    statement: exercise.statement,
    estimatedHours: exercise.estimatedHours,
    subjects: toSubjects(exercise),
    skills: exercise.skills.map(({ skill }) => ({
      id: skill.id,
      name: skill.name,
      group: { id: skill.group.id, name: skill.group.name },
    })),
    images: exercise.images.map(({ placement, position, image }) => ({ placement, position, image: toImage(image) })),
  };
}

export function toExercise(exercise: ExerciseAggregate): Exercise {
  return {
    ...sharedFields(exercise),
    questions: exercise.questions.map(({ id, position, type, statement, expectedAnswer, options }) => ({
      id,
      position,
      type,
      statement,
      expectedAnswer,
      options: options.map((option) => ({
        id: option.id,
        position: option.position,
        text: option.text,
        isCorrect: option.isCorrect,
        image: option.image && toImage(option.image),
      })),
    })),
    createdAt: exercise.createdAt.toISOString(),
    updatedAt: exercise.updatedAt.toISOString(),
  };
}

/** Students must never receive `isCorrect` or `expectedAnswer`, so fields are picked one by one. */
export function toStudentExercise(exercise: ExerciseAggregate): StudentExercise {
  return {
    ...sharedFields(exercise),
    questions: exercise.questions.map(({ id, position, type, statement, options }) => ({
      id,
      position,
      type,
      statement,
      options: options.map((option) => ({
        id: option.id,
        position: option.position,
        text: option.text,
        image: option.image && toImage(option.image),
      })),
    })),
  };
}

export function toExerciseSummary(exercise: ExerciseAggregate): ExerciseSummary {
  return {
    id: exercise.id,
    title: exercise.title,
    estimatedHours: exercise.estimatedHours,
    questionCount: exercise.questions.length,
    subjects: toSubjects(exercise),
  };
}

/** Whether any of these exercises does not exist or belongs to another teacher. */
export async function missingExercises(teacherId: string, exerciseIds: string[]) {
  const ids = [...new Set(exerciseIds)];
  if (ids.length === 0) return false;
  return (await db().$count(exercises, and(eq(exercises.teacherId, teacherId), inArray(exercises.id, ids)))) < ids.length;
}

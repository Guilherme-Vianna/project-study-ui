import "server-only";
import { and, count, eq, inArray, max, type SQL } from "drizzle-orm";
import { z } from "zod";
import { isSingleAttempt, toStudentExercise, type ExerciseAggregate } from "@/features/exercises/server/aggregate";
import { LIMITS } from "@/features/exercises/model";
import { db } from "@/server/db/client";
import { exerciseAttemptAnswers, exerciseAttempts } from "@/server/db/schema";
import { isUniqueViolation, write } from "@/server/db/unit-of-work";
import { conflict, unprocessable } from "@/server/errors";
import * as input from "@/server/input";
import type { AttemptPayload } from "../model";
import type { Attempt, StudentExerciseEntry } from "../types";

const attemptInput = z.object({
  answers: z
    .array(
      z.object({
        questionId: input.id,
        answerText: input.optionalText(LIMITS.text),
        selectedOptionIds: input.distinct(input.id, { max: LIMITS.options.max }).default([]),
      }),
    )
    .min(1)
    .max(LIMITS.questions)
    .refine((answers) => new Set(answers.map(({ questionId }) => questionId)).size === answers.length, "One answer per question"),
  spentHours: input.hours.nullish(),
});

type AttemptInput = z.output<typeof attemptInput>;
type AttemptRow = typeof exerciseAttempts.$inferSelect & { answers: (typeof exerciseAttemptAnswers.$inferSelect)[] };

/** Where an attempt happens: inside a plan assignment or inside a released package. */
export type AttemptContext = { studentId: string; actor: string } & (
  | { assignmentId: string; packageId?: undefined }
  | { packageId: string; assignmentId?: undefined }
);

export function inContext(context: AttemptContext): SQL {
  return context.assignmentId
    ? eq(exerciseAttempts.assignmentId, context.assignmentId)
    : and(eq(exerciseAttempts.packageId, context.packageId!), eq(exerciseAttempts.studentId, context.studentId))!;
}

export function toAttempt(row: AttemptRow): Attempt {
  return {
    id: row.id,
    assignmentId: row.assignmentId,
    packageId: row.packageId,
    studentId: row.studentId,
    exerciseId: row.exerciseId,
    singleAttempt: row.singleAttempt,
    isCorrect: row.isCorrect,
    hours: row.hours,
    submittedAt: row.submittedAt.toISOString(),
    reviewStatus: row.reviewStatus,
    feedback: row.feedback,
    reviewedAt: row.reviewedAt?.toISOString() ?? null,
    answers: row.answers.map((answer) => ({
      questionId: answer.questionId,
      position: answer.position,
      questionType: answer.questionType,
      answerText: answer.answerText,
      selectedOptionIds: answer.selectedOptionIds,
      correctOptionIds: answer.correctOptionIds,
      isCorrect: answer.isCorrect,
    })),
  };
}

export async function toEntries(context: AttemptContext, exercises: ExerciseAggregate[]): Promise<StudentExerciseEntry[]> {
  const ids = exercises.map(({ id }) => id);
  const rows = ids.length
    ? await db()
        .select({ exerciseId: exerciseAttempts.exerciseId, attempts: count(), last: max(exerciseAttempts.submittedAt) })
        .from(exerciseAttempts)
        .where(and(inContext(context), inArray(exerciseAttempts.exerciseId, ids)))
        .groupBy(exerciseAttempts.exerciseId)
    : [];
  const summaries = new Map(rows.map((row) => [row.exerciseId, row]));
  return exercises.map((exercise) => {
    const summary = summaries.get(exercise.id);
    return {
      exercise: toStudentExercise(exercise),
      attemptsCount: summary?.attempts ?? 0,
      lastAttemptAt: summary?.last?.toISOString() ?? null,
      locked: isSingleAttempt(exercise) && summary !== undefined,
    };
  });
}

/** Snapshots the correct options with each answer, so later edits to the exercise never change past results. */
function grade(exercise: ExerciseAggregate, { answers }: AttemptInput) {
  const byQuestion = new Map(answers.map((answer) => [answer.questionId, answer]));
  const matches = byQuestion.size === exercise.questions.length && exercise.questions.every(({ id }) => byQuestion.has(id));
  if (!matches) throw unprocessable("exercise_changed", "Answers do not match the questions");

  return exercise.questions.map((question) => {
    const { answerText, selectedOptionIds } = byQuestion.get(question.id)!;
    const shared = { questionId: question.id, position: question.position, questionType: question.type, answerText, selectedOptionIds };
    if (question.type === "open_answer") {
      if (answerText === null || selectedOptionIds.length) throw unprocessable("invalid_input", "Open answers need text only");
      return { ...shared, correctOptionIds: [], isCorrect: null };
    }
    if (selectedOptionIds.length === 0 || answerText !== null) throw unprocessable("invalid_input", "Choose at least one option");
    const known = new Set(question.options.map(({ id }) => id));
    if (selectedOptionIds.some((id) => !known.has(id))) throw unprocessable("exercise_changed", "Unknown option");
    const correctOptionIds = question.options.filter(({ isCorrect }) => isCorrect).map(({ id }) => id);
    const isCorrect = correctOptionIds.length === selectedOptionIds.length && correctOptionIds.every((id) => selectedOptionIds.includes(id));
    return { ...shared, correctOptionIds, isCorrect };
  });
}

export async function recordAttempt(context: AttemptContext, exercise: ExerciseAggregate, payload: AttemptPayload): Promise<Attempt> {
  const data = attemptInput.parse(payload);
  const hours = data.spentHours ?? exercise.estimatedHours;
  if (hours === null) throw unprocessable("hours_required");
  const answers = grade(exercise, data);
  const undecided = answers.some(({ isCorrect }) => isCorrect === null);
  try {
    return await write(context.actor, async (uow) => {
      const attempt = await uow.insert(exerciseAttempts, {
        assignmentId: context.assignmentId ?? null,
        packageId: context.packageId ?? null,
        studentId: context.studentId,
        exerciseId: exercise.id,
        singleAttempt: isSingleAttempt(exercise),
        isCorrect: undecided ? null : answers.every(({ isCorrect }) => isCorrect),
        hours,
        submittedAt: new Date(),
        reviewStatus: "pending",
      });
      const rows = await uow.insertMany(exerciseAttemptAnswers, answers.map((answer) => ({ attemptId: attempt.id, ...answer })));
      return toAttempt({ ...attempt, answers: rows });
    });
  } catch (error) {
    // Partial unique indexes allow a single attempt when any question is multiple choice.
    if (isUniqueViolation(error)) throw conflict("already_answered");
    throw error;
  }
}

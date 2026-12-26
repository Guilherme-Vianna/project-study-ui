import "server-only";
import { and, desc, eq, inArray, type SQL } from "drizzle-orm";
import { z } from "zod";
import { loadExercises } from "@/features/exercises/server/aggregate";
import { availableInPlan, requireActiveAssignment } from "@/features/plans/server/assignments";
import { requireStudent, requireTeacher } from "@/server/auth/current-user";
import { db } from "@/server/db/client";
import { exerciseAttemptAnswers, exerciseAttempts, exercises } from "@/server/db/schema";
import { write } from "@/server/db/unit-of-work";
import { notFound } from "@/server/errors";
import * as input from "@/server/input";
import { service } from "@/server/service";
import { FEEDBACK_LIMIT, type AttemptPayload, type ReviewStatus } from "../model";
import type { Attempt, StudentExerciseEntry } from "../types";
import { inContext, recordAttempt, toAttempt, toEntries, type AttemptContext } from "./recording";

export type AttemptFilters = {
  packageId?: string;
  studentId?: string;
  exerciseId?: string;
  reviewStatus?: ReviewStatus;
};

const filtersInput = z.object({
  packageId: input.id.optional(),
  studentId: input.id.optional(),
  exerciseId: input.id.optional(),
  reviewStatus: z.enum(["pending", "approved", "rejected"]).optional(),
});

const reviewInput = z.object({
  reviewStatus: z.enum(["pending", "approved", "rejected"]),
  feedback: input.optionalText(FEEDBACK_LIMIT),
});

function loadAttempts(where: SQL | undefined, page: { limit?: number; offset?: number } = {}) {
  return db().query.exerciseAttempts.findMany({
    where,
    with: { answers: { orderBy: exerciseAttemptAnswers.position } },
    orderBy: desc(exerciseAttempts.id),
    ...page,
  });
}

const ownedBy = (teacherId: string) =>
  inArray(exerciseAttempts.exerciseId, db().select({ id: exercises.id }).from(exercises).where(eq(exercises.teacherId, teacherId)));

async function planContext(): Promise<{ context: AttemptContext; planId: string }> {
  const student = await requireStudent();
  const assignment = await requireActiveAssignment(student.id);
  return { context: { studentId: student.id, actor: student.firebaseUid, assignmentId: assignment.id }, planId: assignment.planId };
}

async function findPlanExercise(planId: string, exerciseId: string) {
  const [exercise] = await loadExercises(and(eq(exercises.id, input.id.parse(exerciseId)), availableInPlan(planId)));
  if (!exercise) throw notFound("Exercise");
  return exercise;
}

export const listPlanExercises = service(async (): Promise<StudentExerciseEntry[]> => {
  const { context, planId } = await planContext();
  return toEntries(context, await loadExercises(availableInPlan(planId)));
});

export const getPlanExercise = service(async (exerciseId: string): Promise<StudentExerciseEntry> => {
  const { context, planId } = await planContext();
  const [entry] = await toEntries(context, [await findPlanExercise(planId, exerciseId)]);
  return entry;
});

export const submitAttempt = service(async (exerciseId: string, payload: AttemptPayload): Promise<Attempt> => {
  const { context, planId } = await planContext();
  return recordAttempt(context, await findPlanExercise(planId, exerciseId), payload);
});

export async function listAttemptsIn(context: AttemptContext, exerciseId: string): Promise<Attempt[]> {
  return (await loadAttempts(and(inContext(context), eq(exerciseAttempts.exerciseId, input.id.parse(exerciseId))))).map(toAttempt);
}

export const listMyAttempts = service(async (exerciseId: string): Promise<Attempt[]> => {
  const { context } = await planContext();
  return listAttemptsIn(context, exerciseId);
});

export const listAttempts = service(
  async (filters: AttemptFilters, { offset = 0, limit = 50 } = {}): Promise<{ items: Attempt[]; total: number }> => {
    const teacher = await requireTeacher();
    const { packageId, studentId, exerciseId, reviewStatus } = filtersInput.parse(filters);
    const where = and(
      ownedBy(teacher.id),
      packageId ? eq(exerciseAttempts.packageId, packageId) : undefined,
      studentId ? eq(exerciseAttempts.studentId, studentId) : undefined,
      exerciseId ? eq(exerciseAttempts.exerciseId, exerciseId) : undefined,
      reviewStatus ? eq(exerciseAttempts.reviewStatus, reviewStatus) : undefined,
    );
    const [rows, total] = await Promise.all([loadAttempts(where, { offset, limit }), db().$count(exerciseAttempts, where)]);
    return { items: rows.map(toAttempt), total };
  },
);

async function findForTeacher(teacherId: string, attemptId: string) {
  const [attempt] = await loadAttempts(and(eq(exerciseAttempts.id, input.id.parse(attemptId)), ownedBy(teacherId)));
  if (!attempt) throw notFound("Attempt");
  return attempt;
}

export const getAttempt = service(async (attemptId: string): Promise<Attempt> => {
  const teacher = await requireTeacher();
  return toAttempt(await findForTeacher(teacher.id, attemptId));
});

export const reviewAttempt = service(async (attemptId: string, reviewStatus: ReviewStatus, feedback: string | null): Promise<void> => {
  const teacher = await requireTeacher();
  const data = reviewInput.parse({ reviewStatus, feedback });
  const attempt = await findForTeacher(teacher.id, attemptId);
  if (attempt.reviewStatus === data.reviewStatus && attempt.feedback === data.feedback) return;
  const reviewedAt = data.reviewStatus === "pending" ? null : new Date();
  await write(teacher.firebaseUid, (uow) => uow.update(exerciseAttempts, attempt, { ...data, reviewedAt }));
});

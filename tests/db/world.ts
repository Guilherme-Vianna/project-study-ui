import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { asc, eq } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { expect } from "vitest";
import type { Role } from "@/features/account/roles";
import type { ExercisePayload, QuestionPayload } from "@/features/exercises/model";
import type { Exercise } from "@/features/exercises/types";
import { AppError, type ErrorCode } from "@/server/errors";

export type User = { uid: string; email: string | null; name: string | null; picture: string | null };
export type Person = User & { id: string };

export const currentUser = new AsyncLocalStorage<User>();

const claims = new Map<string, Record<string, unknown>>();
export const identity = {
  claims,
  failNextWrite: false,
  getClaims: async (uid: string) => ({ ...claims.get(uid) }),
  setClaims: async (uid: string, value: Record<string, unknown>) => {
    if (identity.failNextWrite) {
      identity.failNextWrite = false;
      throw new AppError(503, "unavailable");
    }
    claims.set(uid, value);
  },
};

const objects = new Map<string, Buffer>();
export const storage = {
  objects,
  publicUrl: (name: string) => `https://images.test/${name}`,
  uploadObject: async (name: string, data: Buffer) => void objects.set(name, data),
  deleteObjects: async (names: string[]) => names.forEach((name) => objects.delete(name)),
};

/** Runs a service as the given user, exactly like a request with that session cookie. */
export const as = <T>(user: User, run: () => Promise<T>) => currentUser.run(user, run);

export function newUser(name: string | null = null): User {
  return { uid: `user-${randomUUID()}`, email: "user@example.com", name, picture: null };
}

export async function register(role: Role, firstName = "Ada"): Promise<Person> {
  const { registerProfile } = await import("@/features/account/server/service");
  const user = newUser();
  const profile = await as(user, () => registerProfile(role, { firstName, lastName: "Lovelace" }));
  return { ...user, id: profile.id };
}

export async function enroll(teacher: Person, student: Person) {
  const { acceptInvite, createInvite } = await import("@/features/enrollments/server/service");
  const invite = await as(teacher, () => createInvite(null));
  await as(student, () => acceptInvite(invite.token));
  return invite;
}

export async function classroom() {
  const [teacher, student] = await Promise.all([register("teacher"), register("student", "Grace")]);
  await enroll(teacher, student);
  return { teacher, student };
}

export async function failsWith(run: Promise<unknown>, status: number, code?: ErrorCode) {
  const error = await run.then(
    () => null,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(AppError);
  expect((error as AppError).status).toBe(status);
  if (code) expect((error as AppError).code).toBe(code);
}

export const choice = (overrides: Partial<QuestionPayload> = {}): QuestionPayload => ({
  type: "multiple_choice",
  statement: null,
  expectedAnswer: null,
  options: [
    { text: "3", isCorrect: false, imageId: null },
    { text: "4", isCorrect: true, imageId: null },
  ],
  ...overrides,
});

export const open = (expectedAnswer: string | null = null): QuestionPayload => ({
  type: "open_answer",
  statement: null,
  expectedAnswer,
  options: [],
});

export const exercisePayload = (overrides: Partial<ExercisePayload> = {}): ExercisePayload => ({
  title: "Quanto é 2 + 2?",
  statement: null,
  estimatedHours: null,
  subjectIds: [],
  skillIds: [],
  images: [],
  questions: [choice()],
  ...overrides,
});

export async function newExercise(teacher: Person, overrides: Partial<ExercisePayload> = {}): Promise<Exercise> {
  const { createExercise } = await import("@/features/exercises/server/service");
  return as(teacher, () => createExercise(exercisePayload(overrides)));
}

export async function newSubject(teacher: Person, name: string) {
  const { createSubject } = await import("@/features/subjects/server/service");
  return (await as(teacher, () => createSubject({ name, description: null }))).id;
}

export function optionOf(exercise: Exercise, correct: boolean) {
  return exercise.questions[0].options.find(({ isCorrect }) => isCorrect === correct)!.id;
}

export const answerChoice = (exercise: Exercise, correct: boolean) => ({
  answers: [{ questionId: exercise.questions[0].id, selectedOptionIds: [optionOf(exercise, correct)] }],
});

export const answerText = (exercise: Exercise, text: string, spentHours?: number) => ({
  answers: [{ questionId: exercise.questions[0].id, answerText: text }],
  spentHours,
});

type History = PgTable & { id: PgColumn; validFrom: PgColumn; historyId: PgColumn; changedBy: PgColumn; operation: PgColumn };

/** Operations recorded by the given user, oldest first. */
export async function operations(history: History, by: User): Promise<string[]> {
  const { db } = await import("@/server/db/client");
  const rows = await db()
    .select({ operation: history.operation })
    .from(history as PgTable)
    .where(eq(history.changedBy, by.uid))
    .orderBy(asc(history.historyId));
  return rows.map(({ operation }) => operation as string);
}

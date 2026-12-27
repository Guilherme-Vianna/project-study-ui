import "server-only";
import { and, desc, eq, inArray, type SQL } from "drizzle-orm";
import { z } from "zod";
import { missingExercises, exerciseParts, toExerciseSummary } from "@/features/exercises/server/aggregate";
import { requireTeacher } from "@/server/auth/current-user";
import { db } from "@/server/db/client";
import { learningPathSteps, mockExamItems, mockExams } from "@/server/db/schema";
import { write, type UnitOfWork } from "@/server/db/unit-of-work";
import { conflict, notFound, unprocessable } from "@/server/errors";
import * as input from "@/server/input";
import { service } from "@/server/service";
import { MOCK_EXAM_LIMITS, type MockExamPayload } from "../model";
import type { MockExam } from "../types";

const mockExamInput = z.object({
  title: input.requiredText(MOCK_EXAM_LIMITS.title),
  description: input.optionalText(MOCK_EXAM_LIMITS.description),
  minimumScore: z.int().min(MOCK_EXAM_LIMITS.score.min).max(MOCK_EXAM_LIMITS.score.max).nullable(),
  exerciseIds: input.distinct(input.id, { min: 1, max: MOCK_EXAM_LIMITS.exercises }),
});

function loadMockExams(where: SQL | undefined) {
  return db().query.mockExams.findMany({
    where,
    with: {
      items: { orderBy: mockExamItems.position, with: { exercise: { with: exerciseParts } } },
      steps: { with: { path: true } },
    },
    orderBy: desc(mockExams.id),
  });
}

type MockExamAggregate = Awaited<ReturnType<typeof loadMockExams>>[number];

function toMockExam(exam: MockExamAggregate): MockExam {
  const paths = new Map(exam.steps.map(({ path }) => [path.id, { id: path.id, title: path.title }]));
  return {
    id: exam.id,
    title: exam.title,
    description: exam.description,
    minimumScore: exam.minimumScore,
    exercises: exam.items.map(({ exercise }) => toExerciseSummary(exercise)),
    paths: [...paths.values()],
    createdAt: exam.createdAt.toISOString(),
    updatedAt: exam.updatedAt.toISOString(),
  };
}

async function findOwned(teacherId: string, mockExamId: string) {
  const [exam] = await loadMockExams(and(eq(mockExams.id, input.id.parse(mockExamId)), eq(mockExams.teacherId, teacherId)));
  if (!exam) throw notFound("Mock exam");
  return exam;
}

async function parseMockExam(teacherId: string, payload: MockExamPayload) {
  const data = mockExamInput.parse(payload);
  if (await missingExercises(teacherId, data.exerciseIds)) throw unprocessable("unknown_exercises");
  return data;
}

async function syncItems(uow: UnitOfWork, mockExamId: string, existing: MockExamAggregate["items"], exerciseIds: string[]) {
  const byExercise = new Map(existing.map((item) => [item.exerciseId, item]));
  await uow.deleteIds(mockExamItems, existing.filter(({ exerciseId }) => !exerciseIds.includes(exerciseId)).map(({ id }) => id));
  const added = [];
  for (const [position, exerciseId] of exerciseIds.entries()) {
    const current = byExercise.get(exerciseId);
    if (current) await uow.update(mockExamItems, current, { position });
    else added.push({ mockExamId, exerciseId, position });
  }
  await uow.insertMany(mockExamItems, added);
}

/** Whether any of these mock exams does not exist or belongs to another teacher. */
export async function missingMockExams(teacherId: string, mockExamIds: string[]) {
  const ids = [...new Set(mockExamIds)];
  if (ids.length === 0) return false;
  return (await db().$count(mockExams, and(eq(mockExams.teacherId, teacherId), inArray(mockExams.id, ids)))) < ids.length;
}

export const listMockExams = service(async (): Promise<MockExam[]> => {
  const teacher = await requireTeacher();
  return (await loadMockExams(eq(mockExams.teacherId, teacher.id))).map(toMockExam);
});

export const getMockExam = service(async (mockExamId: string): Promise<MockExam> => {
  const teacher = await requireTeacher();
  return toMockExam(await findOwned(teacher.id, mockExamId));
});

export async function insertMockExam(uow: UnitOfWork, teacherId: string, { exerciseIds, ...values }: MockExamPayload): Promise<string> {
  const { id } = await uow.insert(mockExams, { teacherId, ...values });
  await syncItems(uow, id, [], exerciseIds);
  return id;
}

export const createMockExam = service(async (payload: MockExamPayload): Promise<{ id: string }> => {
  const teacher = await requireTeacher();
  const data = await parseMockExam(teacher.id, payload);
  return write(teacher.firebaseUid, async (uow) => ({ id: await insertMockExam(uow, teacher.id, data) }));
});

export const replaceMockExam = service(async (mockExamId: string, payload: MockExamPayload): Promise<{ id: string }> => {
  const teacher = await requireTeacher();
  const exam = await findOwned(teacher.id, mockExamId);
  const { exerciseIds, ...values } = await parseMockExam(teacher.id, payload);
  await write(teacher.firebaseUid, async (uow) => {
    await uow.update(mockExams, exam, values);
    await syncItems(uow, exam.id, exam.items, exerciseIds);
  });
  return { id: exam.id };
});

export const deleteMockExam = service(async (mockExamId: string): Promise<void> => {
  const teacher = await requireTeacher();
  const { id } = await findOwned(teacher.id, mockExamId);
  if (await db().$count(learningPathSteps, eq(learningPathSteps.mockExamId, id))) throw conflict("in_use");
  await write(teacher.firebaseUid, async (uow) => {
    await uow.delete(mockExamItems, eq(mockExamItems.mockExamId, id));
    await uow.deleteIds(mockExams, [id]);
  });
});

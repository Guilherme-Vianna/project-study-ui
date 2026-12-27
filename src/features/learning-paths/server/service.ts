import "server-only";
import { and, desc, eq, inArray, type SQL } from "drizzle-orm";
import { z } from "zod";
import { missingExercises, exerciseParts, toExerciseSummary } from "@/features/exercises/server/aggregate";
import { missingMockExams } from "@/features/mock-exams/server/service";
import { missingSubjects } from "@/features/subjects/server/service";
import { requireTeacher } from "@/server/auth/current-user";
import { db } from "@/server/db/client";
import {
  learningPaths,
  learningPathStepExercises,
  learningPathStepLinks,
  learningPathSteps,
  mockExamItems,
} from "@/server/db/schema";
import { write, type UnitOfWork } from "@/server/db/unit-of-work";
import { notFound, unprocessable } from "@/server/errors";
import * as input from "@/server/input";
import { service } from "@/server/service";
import { PATH_LIMITS, type LearningPathPayload } from "../model";
import type { LearningPath, LearningPathStep } from "../types";

const stepId = input.id.nullable();
const stepTitle = input.requiredText(PATH_LIMITS.title);

const theoryInput = z
  .object({
    id: stepId,
    kind: z.literal("theory"),
    title: stepTitle,
    content: input.optionalText(PATH_LIMITS.content),
    links: z
      .array(z.object({ title: input.optionalText(PATH_LIMITS.title), url: input.httpUrl(PATH_LIMITS.url) }))
      .max(PATH_LIMITS.links),
  })
  .refine((step) => step.content !== null || step.links.length > 0, "A theory step needs text or a link");

const stepInput = z.union([
  theoryInput,
  z.object({
    id: stepId,
    kind: z.literal("exercises"),
    title: stepTitle,
    exerciseIds: input.distinct(input.id, { min: 1, max: PATH_LIMITS.exercises }),
  }),
  z.object({ id: stepId, kind: z.literal("mock_exam"), mockExamId: input.id }),
]);

const pathInput = z.object({
  title: input.requiredText(PATH_LIMITS.title),
  description: input.optionalText(PATH_LIMITS.description),
  subjectId: input.id,
  steps: z.array(stepInput).min(1).max(PATH_LIMITS.steps),
});

type StepInput = z.infer<typeof stepInput>;
type PathInput = z.infer<typeof pathInput>;

function loadPaths(where: SQL | undefined) {
  return db().query.learningPaths.findMany({
    where,
    with: {
      subject: true,
      steps: {
        orderBy: learningPathSteps.position,
        with: {
          links: { orderBy: learningPathStepLinks.position },
          exercises: { orderBy: learningPathStepExercises.position, with: { exercise: { with: exerciseParts } } },
          mockExam: { with: { items: { columns: { id: true }, orderBy: mockExamItems.position } } },
        },
      },
    },
    orderBy: desc(learningPaths.id),
  });
}

type PathAggregate = Awaited<ReturnType<typeof loadPaths>>[number];
type StepAggregate = PathAggregate["steps"][number];

function toStep({ id, kind, title, content, links, exercises, mockExam }: StepAggregate): LearningPathStep {
  if (kind === "mock_exam") {
    const { id: examId, title: examTitle, minimumScore, items } = mockExam!;
    return { id, kind, mockExam: { id: examId, title: examTitle, minimumScore, exerciseCount: items.length } };
  }
  if (kind === "exercises") return { id, kind, title: title!, exercises: exercises.map(({ exercise }) => toExerciseSummary(exercise)) };
  return { id, kind, title: title!, content, links: links.map((link) => ({ id: link.id, title: link.title, url: link.url })) };
}

function toPath(path: PathAggregate): LearningPath {
  return {
    id: path.id,
    title: path.title,
    description: path.description,
    subject: { id: path.subject.id, name: path.subject.name },
    steps: path.steps.map(toStep),
    createdAt: path.createdAt.toISOString(),
    updatedAt: path.updatedAt.toISOString(),
  };
}

async function findOwned(teacherId: string, pathId: string) {
  const [path] = await loadPaths(and(eq(learningPaths.id, input.id.parse(pathId)), eq(learningPaths.teacherId, teacherId)));
  if (!path) throw notFound("Learning path");
  return path;
}

async function parsePath(teacherId: string, payload: LearningPathPayload, existing: StepAggregate[]) {
  const data = pathInput.parse(payload);
  const kinds = new Map(existing.map((step) => [step.id, step.kind]));
  const kept = data.steps.filter((step) => step.id !== null);
  // The kind of a step never changes, so a step sent with another kind is as unknown as one from another path.
  if (kept.some((step) => kinds.get(step.id!) !== step.kind) || new Set(kept.map(({ id }) => id)).size < kept.length) {
    throw unprocessable("unknown_steps");
  }
  const exerciseIds = data.steps.flatMap((step) => (step.kind === "exercises" ? step.exerciseIds : []));
  const mockExamIds = data.steps.flatMap((step) => (step.kind === "mock_exam" ? [step.mockExamId] : []));
  if (await missingSubjects(teacherId, [data.subjectId])) throw unprocessable("unknown_subjects");
  if (await missingExercises(teacherId, exerciseIds)) throw unprocessable("unknown_exercises");
  if (await missingMockExams(teacherId, mockExamIds)) throw unprocessable("unknown_mock_exams");
  return data;
}

function stepColumns(step: StepInput, position: number) {
  return {
    position,
    title: step.kind === "mock_exam" ? null : step.title,
    content: step.kind === "theory" ? step.content : null,
    mockExamId: step.kind === "mock_exam" ? step.mockExamId : null,
  };
}

async function deleteSteps(uow: UnitOfWork, ids: string[]) {
  if (ids.length === 0) return;
  await uow.delete(learningPathStepLinks, inArray(learningPathStepLinks.stepId, ids));
  await uow.delete(learningPathStepExercises, inArray(learningPathStepExercises.stepId, ids));
  await uow.deleteIds(learningPathSteps, ids);
}

async function syncLinks(uow: UnitOfWork, stepId: string, existing: StepAggregate["links"], links: { title: string | null; url: string }[]) {
  await uow.deleteIds(learningPathStepLinks, existing.slice(links.length).map(({ id }) => id));
  for (const [position, link] of links.slice(0, existing.length).entries()) {
    await uow.update(learningPathStepLinks, existing[position], { ...link, position });
  }
  const added = links.slice(existing.length).map((link, index) => ({ stepId, position: existing.length + index, ...link }));
  await uow.insertMany(learningPathStepLinks, added);
}

async function syncExercises(uow: UnitOfWork, stepId: string, existing: StepAggregate["exercises"], exerciseIds: string[]) {
  const byExercise = new Map(existing.map((item) => [item.exerciseId, item]));
  await uow.deleteIds(learningPathStepExercises, existing.filter(({ exerciseId }) => !exerciseIds.includes(exerciseId)).map(({ id }) => id));
  const added = [];
  for (const [position, exerciseId] of exerciseIds.entries()) {
    const current = byExercise.get(exerciseId);
    if (current) await uow.update(learningPathStepExercises, current, { position });
    else added.push({ stepId, exerciseId, position });
  }
  await uow.insertMany(learningPathStepExercises, added);
}

async function syncSteps(uow: UnitOfWork, pathId: string, existing: StepAggregate[], steps: StepInput[]) {
  const byId = new Map(existing.map((step) => [step.id, step]));
  const keptIds = new Set(steps.map(({ id }) => id));
  await deleteSteps(uow, existing.filter(({ id }) => !keptIds.has(id)).map(({ id }) => id));
  for (const [position, step] of steps.entries()) {
    const current = step.id ? byId.get(step.id) : undefined;
    const columns = stepColumns(step, position);
    if (current) await uow.update(learningPathSteps, current, columns);
    const id = current?.id ?? (await uow.insert(learningPathSteps, { pathId, kind: step.kind, ...columns })).id;
    if (step.kind === "theory") await syncLinks(uow, id, current?.links ?? [], step.links);
    if (step.kind === "exercises") await syncExercises(uow, id, current?.exercises ?? [], step.exerciseIds);
  }
}

export const listLearningPaths = service(async (): Promise<LearningPath[]> => {
  const teacher = await requireTeacher();
  return (await loadPaths(eq(learningPaths.teacherId, teacher.id))).map(toPath);
});

export const getLearningPath = service(async (pathId: string): Promise<LearningPath> => {
  const teacher = await requireTeacher();
  return toPath(await findOwned(teacher.id, pathId));
});

export async function insertLearningPath(uow: UnitOfWork, teacherId: string, { steps, ...values }: PathInput): Promise<string> {
  const { id } = await uow.insert(learningPaths, { teacherId, ...values });
  await syncSteps(uow, id, [], steps);
  return id;
}

export const createLearningPath = service(async (payload: LearningPathPayload): Promise<{ id: string }> => {
  const teacher = await requireTeacher();
  const data = await parsePath(teacher.id, payload, []);
  return write(teacher.firebaseUid, async (uow) => ({ id: await insertLearningPath(uow, teacher.id, data) }));
});

export const replaceLearningPath = service(async (pathId: string, payload: LearningPathPayload): Promise<{ id: string }> => {
  const teacher = await requireTeacher();
  const path = await findOwned(teacher.id, pathId);
  const { steps, ...values } = await parsePath(teacher.id, payload, path.steps);
  await write(teacher.firebaseUid, async (uow) => {
    await uow.update(learningPaths, path, values);
    await syncSteps(uow, path.id, path.steps, steps);
  });
  return { id: path.id };
});

export const deleteLearningPath = service(async (pathId: string): Promise<void> => {
  const teacher = await requireTeacher();
  const path = await findOwned(teacher.id, pathId);
  await write(teacher.firebaseUid, async (uow) => {
    await deleteSteps(uow, path.steps.map(({ id }) => id));
    await uow.deleteIds(learningPaths, [path.id]);
  });
});

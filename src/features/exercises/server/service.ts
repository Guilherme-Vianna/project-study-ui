import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { missingImages } from "@/features/images/server/service";
import { missingSkills } from "@/features/skills/server/service";
import { missingSubjects } from "@/features/subjects/server/service";
import { requireTeacher } from "@/server/auth/current-user";
import { db } from "@/server/db/client";
import {
  exerciseAttempts,
  exerciseImages,
  exerciseOptions,
  exercisePackageItems,
  exerciseQuestions,
  exercises,
  exerciseSkills,
  exerciseSubjects,
  learningPathStepExercises,
  mockExamItems,
} from "@/server/db/schema";
import { write, type UnitOfWork } from "@/server/db/unit-of-work";
import { conflict, notFound, unprocessable } from "@/server/errors";
import * as input from "@/server/input";
import { service } from "@/server/service";
import { LIMITS, type ExercisePayload } from "../model";
import type { Exercise } from "../types";
import { loadExercises, toExercise, type ExerciseAggregate } from "./aggregate";

const text = input.optionalText(LIMITS.text);

const optionInput = z
  .object({ text, isCorrect: z.boolean(), imageId: input.id.nullable() })
  .refine((option) => option.text !== null || option.imageId !== null, "An option needs text or an image");

const questionInput = z
  .object({
    type: z.enum(["multiple_choice", "open_answer"]),
    statement: text,
    expectedAnswer: text,
    options: z.array(optionInput).max(LIMITS.options.max),
  })
  .refine(
    ({ type, options, expectedAnswer }) =>
      type === "open_answer"
        ? options.length === 0
        : options.length >= LIMITS.options.min && options.some(({ isCorrect }) => isCorrect) && expectedAnswer === null,
    "Options do not match the question type",
  );

export const exerciseInput = z.object({
  title: input.requiredText(LIMITS.title),
  statement: text,
  estimatedHours: input.hours.nullable(),
  subjectIds: input.distinct(input.id, { max: LIMITS.subjects }),
  skillIds: input.distinct(input.id, { max: LIMITS.skills }),
  images: z
    .array(z.object({ imageId: input.id, placement: z.enum(["statement", "attachment"]) }))
    .max(LIMITS.images)
    .refine((images) => new Set(images.map(({ imageId }) => imageId)).size === images.length, "Images must be distinct"),
  questions: z.array(questionInput).min(1).max(LIMITS.questions),
});

type ExerciseInput = z.output<typeof exerciseInput>;
type Parts = Pick<ExerciseAggregate, "questions" | "subjects" | "skills" | "images">;

const NO_PARTS: Parts = { questions: [], subjects: [], skills: [], images: [] };

async function validateReferences(teacherId: string, data: ExerciseInput) {
  const optionImages = data.questions.flatMap(({ options }) => options.flatMap(({ imageId }) => imageId ?? []));
  const imageIds = [...new Set([...data.images.map(({ imageId }) => imageId), ...optionImages])];
  if (await missingSubjects(teacherId, data.subjectIds)) throw unprocessable("unknown_subjects");
  if (await missingSkills(teacherId, data.skillIds)) throw unprocessable("unknown_skills");
  if (await missingImages(teacherId, imageIds)) throw unprocessable("unknown_images");
}

async function findOwned(teacherId: string, exerciseId: string) {
  const [exercise] = await loadExercises(and(eq(exercises.id, input.id.parse(exerciseId)), eq(exercises.teacherId, teacherId)));
  if (!exercise) throw notFound("Exercise");
  return exercise;
}

/** Questions and options are matched by position, so editing keeps their ids and past answers stay linked. */
async function syncQuestions(uow: UnitOfWork, exerciseId: string, existing: Parts["questions"], wanted: ExerciseInput["questions"]) {
  const stale = existing.slice(wanted.length);
  await uow.deleteIds(exerciseOptions, stale.flatMap(({ options }) => options.map(({ id }) => id)));
  await uow.deleteIds(exerciseQuestions, stale.map(({ id }) => id));

  for (const [position, { options, ...fields }] of wanted.entries()) {
    const current = existing[position];
    if (current) await uow.update(exerciseQuestions, current, fields);
    const questionId = current?.id ?? (await uow.insert(exerciseQuestions, { exerciseId, position, ...fields })).id;
    await syncOptions(uow, questionId, current?.options ?? [], options);
  }
}

async function syncOptions(
  uow: UnitOfWork,
  questionId: string,
  existing: Parts["questions"][number]["options"],
  wanted: ExerciseInput["questions"][number]["options"],
) {
  await uow.deleteIds(exerciseOptions, existing.slice(wanted.length).map(({ id }) => id));
  for (const [position, current] of existing.slice(0, wanted.length).entries()) {
    await uow.update(exerciseOptions, current, wanted[position]);
  }
  const added = wanted.slice(existing.length).map((option, index) => ({ questionId, position: existing.length + index, ...option }));
  await uow.insertMany(exerciseOptions, added);
}

async function syncLinks(uow: UnitOfWork, exerciseId: string, existing: Parts, data: ExerciseInput) {
  const subjectIds = new Set(existing.subjects.map(({ subjectId }) => subjectId));
  await uow.deleteIds(exerciseSubjects, existing.subjects.filter(({ subjectId }) => !data.subjectIds.includes(subjectId)).map(({ id }) => id));
  await uow.insertMany(
    exerciseSubjects,
    data.subjectIds.filter((subjectId) => !subjectIds.has(subjectId)).map((subjectId) => ({ exerciseId, subjectId })),
  );

  const skillIds = new Set(existing.skills.map(({ skillId }) => skillId));
  await uow.deleteIds(exerciseSkills, existing.skills.filter(({ skillId }) => !data.skillIds.includes(skillId)).map(({ id }) => id));
  await uow.insertMany(
    exerciseSkills,
    data.skillIds.filter((skillId) => !skillIds.has(skillId)).map((skillId) => ({ exerciseId, skillId })),
  );

  const byImage = new Map(existing.images.map((link) => [link.imageId, link]));
  const wantedImages = new Set(data.images.map(({ imageId }) => imageId));
  await uow.deleteIds(exerciseImages, existing.images.filter(({ imageId }) => !wantedImages.has(imageId)).map(({ id }) => id));
  const added = [];
  for (const [position, { imageId, placement }] of data.images.entries()) {
    const current = byImage.get(imageId);
    if (current) await uow.update(exerciseImages, current, { placement, position });
    else added.push({ exerciseId, imageId, placement, position });
  }
  await uow.insertMany(exerciseImages, added);
}

const scalars = ({ title, statement, estimatedHours }: ExerciseInput) => ({ title, statement, estimatedHours });

export const listMyExercises = service(async (): Promise<Exercise[]> => {
  const teacher = await requireTeacher();
  return (await loadExercises(eq(exercises.teacherId, teacher.id))).map(toExercise);
});

export const getExercise = service(async (exerciseId: string): Promise<Exercise> => {
  const teacher = await requireTeacher();
  return toExercise(await findOwned(teacher.id, exerciseId));
});

export async function insertExercise(uow: UnitOfWork, teacherId: string, data: ExerciseInput): Promise<string> {
  const { id } = await uow.insert(exercises, { teacherId, ...scalars(data) });
  await syncQuestions(uow, id, [], data.questions);
  await syncLinks(uow, id, NO_PARTS, data);
  return id;
}

export const createExercise = service(async (payload: ExercisePayload): Promise<Exercise> => {
  const teacher = await requireTeacher();
  const data = exerciseInput.parse(payload);
  await validateReferences(teacher.id, data);
  const id = await write(teacher.firebaseUid, (uow) => insertExercise(uow, teacher.id, data));
  return toExercise(await findOwned(teacher.id, id));
});

export const replaceExercise = service(async (exerciseId: string, payload: ExercisePayload): Promise<Exercise> => {
  const teacher = await requireTeacher();
  const data = exerciseInput.parse(payload);
  const exercise = await findOwned(teacher.id, exerciseId);
  await validateReferences(teacher.id, data);
  await write(teacher.firebaseUid, async (uow) => {
    await uow.update(exercises, exercise, scalars(data));
    await syncQuestions(uow, exercise.id, exercise.questions, data.questions);
    await syncLinks(uow, exercise.id, exercise, data);
  });
  return toExercise(await findOwned(teacher.id, exercise.id));
});

export const deleteExercise = service(async (exerciseId: string): Promise<void> => {
  const teacher = await requireTeacher();
  const { id } = await findOwned(teacher.id, exerciseId);
  if (await db().$count(exerciseAttempts, eq(exerciseAttempts.exerciseId, id))) throw conflict("in_use");
  await write(teacher.firebaseUid, async (uow) => {
    const questions = uow.tx.select({ id: exerciseQuestions.id }).from(exerciseQuestions).where(eq(exerciseQuestions.exerciseId, id));
    await uow.delete(exerciseOptions, inArray(exerciseOptions.questionId, questions));
    await uow.delete(exerciseQuestions, eq(exerciseQuestions.exerciseId, id));
    await uow.delete(exerciseSubjects, eq(exerciseSubjects.exerciseId, id));
    await uow.delete(exerciseSkills, eq(exerciseSkills.exerciseId, id));
    await uow.delete(exerciseImages, eq(exerciseImages.exerciseId, id));
    await uow.delete(exercisePackageItems, eq(exercisePackageItems.exerciseId, id));
    await uow.delete(mockExamItems, eq(mockExamItems.exerciseId, id));
    await uow.delete(learningPathStepExercises, eq(learningPathStepExercises.exerciseId, id));
    await uow.deleteIds(exercises, [id]);
  });
});

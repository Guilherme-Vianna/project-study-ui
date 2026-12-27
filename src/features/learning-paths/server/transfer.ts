import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { LIMITS, type QuestionPayload } from "@/features/exercises/model";
import { loadExercises, toExercise } from "@/features/exercises/server/aggregate";
import { exerciseInput, insertExercise, listMyExercises } from "@/features/exercises/server/service";
import type { Exercise } from "@/features/exercises/types";
import { MOCK_EXAM_LIMITS } from "@/features/mock-exams/model";
import { getMockExam, insertMockExam, listMockExams } from "@/features/mock-exams/server/service";
import { listMySubjects } from "@/features/subjects/server/service";
import { SUBJECT_NAME_MAX } from "@/features/subjects/validation";
import { requireTeacher } from "@/server/auth/current-user";
import { exercises as exerciseTable, subjects as subjectTable } from "@/server/db/schema";
import { write } from "@/server/db/unit-of-work";
import * as input from "@/server/input";
import { service } from "@/server/service";
import { PATH_FILE_FORMAT, PATH_LIMITS } from "../model";
import { getLearningPath, insertLearningPath } from "./service";

const MAX_FILE_EXERCISES = 500;

const ref = input.requiredText(50);
const refs = (max: number) => input.distinct(ref, { max });
const subjectName = input.requiredText(SUBJECT_NAME_MAX);
const text = input.optionalText(LIMITS.text);

const fileExercise = z.object({
  ref,
  title: input.requiredText(LIMITS.title),
  statement: text,
  estimatedHours: input.hours.nullish().transform((value) => value ?? null),
  subjects: z.array(subjectName).max(LIMITS.subjects).default([]),
  questions: z
    .array(
      z
        .object({
          type: z.enum(["multiple_choice", "open_answer"]),
          statement: text,
          expectedAnswer: text,
          options: z.array(z.object({ text: input.requiredText(LIMITS.text), isCorrect: z.boolean() })).default([]),
        })
        .transform(
          (question): z.input<typeof exerciseInput>["questions"][number] => ({
            ...question,
            options: question.options.map((option) => ({ ...option, imageId: null })),
          }),
        )
        .pipe(exerciseInput.shape.questions.element),
    )
    .min(1)
    .max(LIMITS.questions),
});

const fileMockExam = z.object({
  ref,
  title: input.requiredText(MOCK_EXAM_LIMITS.title),
  description: input.optionalText(MOCK_EXAM_LIMITS.description),
  minimumScore: z.int().min(MOCK_EXAM_LIMITS.score.min).max(MOCK_EXAM_LIMITS.score.max).nullish().transform((value) => value ?? null),
  exercises: refs(MOCK_EXAM_LIMITS.exercises),
});

const stepTitle = input.requiredText(PATH_LIMITS.title);

// Lists of exercises may be empty: deleting an exercise already leaves steps and mock exams like that.
const fileStep = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("theory"),
      title: stepTitle,
      content: input.optionalText(PATH_LIMITS.content),
      links: z
        .array(z.object({ title: input.optionalText(PATH_LIMITS.title), url: input.httpUrl(PATH_LIMITS.url) }))
        .max(PATH_LIMITS.links)
        .default([]),
    })
    .refine((step) => step.content !== null || step.links.length > 0, "A theory step needs text or a link"),
  z.object({ kind: z.literal("exercises"), title: stepTitle, exercises: refs(PATH_LIMITS.exercises) }),
  z.object({ kind: z.literal("mock_exam"), mockExam: ref }),
]);

const pathFile = z
  .object({
    format: z.literal(PATH_FILE_FORMAT),
    version: z.literal(1),
    title: input.requiredText(PATH_LIMITS.title),
    description: input.optionalText(PATH_LIMITS.description),
    subject: subjectName,
    steps: z.array(fileStep).min(1).max(PATH_LIMITS.steps),
    exercises: z.array(fileExercise).max(MAX_FILE_EXERCISES).default([]),
    mockExams: z.array(fileMockExam).max(PATH_LIMITS.steps).default([]),
  })
  .superRefine(({ steps, exercises, mockExams }, context) => {
    const report = (path: (string | number)[], message: string) => context.addIssue({ code: "custom", path, message });
    const collect = (items: { ref: string }[], list: string) => {
      const known = new Set<string>();
      items.forEach((item, index) => {
        if (known.has(item.ref)) report([list, index, "ref"], "Repeated ref");
        known.add(item.ref);
      });
      return known;
    };
    const exerciseRefs = collect(exercises, "exercises");
    const examRefs = collect(mockExams, "mockExams");
    const check = (used: string[], path: (string | number)[]) =>
      used.forEach((value, index) => exerciseRefs.has(value) || report([...path, index], "Unknown ref"));
    mockExams.forEach((exam, index) => check(exam.exercises, ["mockExams", index, "exercises"]));
    steps.forEach((step, index) => {
      if (step.kind === "exercises") check(step.exercises, ["steps", index, "exercises"]);
      if (step.kind === "mock_exam" && !examRefs.has(step.mockExam)) report(["steps", index, "mockExam"], "Unknown ref");
    });
  });

export type LearningPathFile = z.input<typeof pathFile>;
type Content = Pick<z.output<typeof fileExercise>, "title" | "statement" | "estimatedHours" | "subjects"> & {
  questions: (Pick<QuestionPayload, "type" | "statement" | "expectedAnswer"> & { options: { text: string | null; isCorrect: boolean }[] })[];
};

function toFileExercise(exercise: Exercise, ref: string) {
  return {
    ref,
    title: exercise.title,
    statement: exercise.statement,
    estimatedHours: exercise.estimatedHours,
    subjects: exercise.subjects.map(({ name }) => name),
    questions: exercise.questions.map(({ type, statement, expectedAnswer, options }) => ({
      type,
      statement,
      expectedAnswer,
      // Images stay out of the file, and an option cannot be empty.
      options: options.map((option) => ({ text: option.text ?? "[imagem]", isCorrect: option.isCorrect })),
    })),
  };
}

const lower = (name: string) => name.trim().toLowerCase();

/** Equal for exercises that a file cannot tell apart. */
function contentKey({ title, statement, estimatedHours, subjects, questions }: Content) {
  const parts = questions.map((question) => [
    question.type,
    question.statement,
    question.expectedAnswer,
    question.options.map((option) => [option.text, option.isCorrect]),
  ]);
  return JSON.stringify([title, statement, estimatedHours, [...new Set(subjects.map(lower))].sort(), parts]);
}

/** Hands out each existing id once, so equal items in the file never collapse into one. */
function reusable<T extends { id: string }>(items: T[], keyOf: (item: T) => string) {
  const ids = new Map<string, string[]>();
  for (const item of items) ids.set(keyOf(item), [...(ids.get(keyOf(item)) ?? []), item.id]);
  return (key: string) => ids.get(key)?.shift();
}

export const exportLearningPath = service(async (pathId: string): Promise<LearningPathFile> => {
  const teacher = await requireTeacher();
  const path = await getLearningPath(pathId);
  const examIds = [...new Set(path.steps.flatMap((step) => (step.kind === "mock_exam" ? [step.mockExam.id] : [])))];
  const exams = await Promise.all(examIds.map((id) => getMockExam(id)));
  const summaries = [...path.steps.flatMap((step) => (step.kind === "exercises" ? step.exercises : [])), ...exams.flatMap((exam) => exam.exercises)];
  const exerciseIds = [...new Set(summaries.map(({ id }) => id))];
  const rows = exerciseIds.length
    ? await loadExercises(and(eq(exerciseTable.teacherId, teacher.id), inArray(exerciseTable.id, exerciseIds)))
    : [];
  const exerciseRefs = new Map(rows.map(({ id }, index) => [id, `exercicio-${index + 1}`]));
  const examRefs = new Map(examIds.map((id, index) => [id, `simulado-${index + 1}`]));
  const refsOf = (items: { id: string }[]) => items.map(({ id }) => exerciseRefs.get(id)!);

  return {
    format: PATH_FILE_FORMAT,
    version: 1,
    title: path.title,
    description: path.description,
    subject: path.subject.name,
    steps: path.steps.map((step) => {
      if (step.kind === "mock_exam") return { kind: step.kind, mockExam: examRefs.get(step.mockExam.id)! };
      if (step.kind === "exercises") return { kind: step.kind, title: step.title, exercises: refsOf(step.exercises) };
      return { kind: step.kind, title: step.title, content: step.content, links: step.links.map(({ title, url }) => ({ title, url })) };
    }),
    exercises: rows.map((row) => toFileExercise(toExercise(row), exerciseRefs.get(row.id)!)),
    mockExams: exams.map(({ id, title, description, minimumScore, exercises }) => ({
      ref: examRefs.get(id)!,
      title,
      description,
      minimumScore,
      exercises: refsOf(exercises),
    })),
  };
});

/** Always creates a new path. Subjects, exercises and mock exams the teacher already has are reused, not duplicated. */
export const importLearningPath = service(async (content: unknown): Promise<{ id: string }> => {
  const teacher = await requireTeacher();
  const file = pathFile.parse(content);
  const [mySubjects, myExercises, myExams] = await Promise.all([listMySubjects(), listMyExercises(), listMockExams()]);
  const subjectIds = new Map(mySubjects.map(({ id, name }) => [lower(name), id]));
  const findExercise = reusable(myExercises, (exercise) => contentKey(toFileExercise(exercise, "")));
  const examKey = (exam: { title: string; description: string | null; minimumScore: number | null }, exerciseIds: string[]) =>
    JSON.stringify([exam.title, exam.description, exam.minimumScore, exerciseIds]);
  const findExam = reusable(myExams, (exam) => examKey(exam, exam.exercises.map(({ id }) => id)));

  return write(teacher.firebaseUid, async (uow) => {
    const subjectIdOf = async (name: string) => {
      const known = subjectIds.get(lower(name));
      if (known) return known;
      const { id } = await uow.insert(subjectTable, { teacherId: teacher.id, name, description: null });
      subjectIds.set(lower(name), id);
      return id;
    };

    const subjectId = await subjectIdOf(file.subject);
    const exerciseIds = new Map<string, string>();
    for (const { ref, subjects, ...exercise } of file.exercises) {
      const found = findExercise(contentKey({ subjects, ...exercise }));
      if (found) {
        exerciseIds.set(ref, found);
        continue;
      }
      const ids = new Set<string>();
      for (const name of subjects) ids.add(await subjectIdOf(name));
      exerciseIds.set(ref, await insertExercise(uow, teacher.id, { ...exercise, subjectIds: [...ids], skillIds: [], images: [] }));
    }

    const examIds = new Map<string, string>();
    for (const { ref, exercises, ...exam } of file.mockExams) {
      const ids = exercises.map((item) => exerciseIds.get(item)!);
      examIds.set(ref, findExam(examKey(exam, ids)) ?? (await insertMockExam(uow, teacher.id, { ...exam, exerciseIds: ids })));
    }

    const steps = file.steps.map((step) => {
      if (step.kind === "mock_exam") return { id: null, kind: step.kind, mockExamId: examIds.get(step.mockExam)! };
      if (step.kind === "exercises") return { id: null, kind: step.kind, title: step.title, exerciseIds: step.exercises.map((item) => exerciseIds.get(item)!) };
      return { id: null, ...step };
    });
    return { id: await insertLearningPath(uow, teacher.id, { title: file.title, description: file.description, subjectId, steps }) };
  });
});

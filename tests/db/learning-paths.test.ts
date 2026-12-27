import { describe, expect, it } from "vitest";
import { unregister } from "@/features/account/server/service";
import { deleteExercise, listMyExercises } from "@/features/exercises/server/service";
import type { StepPayload } from "@/features/learning-paths/model";
import {
  createLearningPath,
  deleteLearningPath,
  getLearningPath,
  listLearningPaths,
  replaceLearningPath,
} from "@/features/learning-paths/server/service";
import { exportLearningPath, importLearningPath } from "@/features/learning-paths/server/transfer";
import { createMockExam, deleteMockExam, getMockExam, listMockExams, replaceMockExam } from "@/features/mock-exams/server/service";
import { deleteSubject, listMySubjects } from "@/features/subjects/server/service";
import { learningPathStepsHistory } from "@/server/db/schema";
import { as, failsWith, newExercise, newSubject, operations, register, type Person } from "./world";

async function scenario() {
  const teacher = await register("teacher");
  const [first, second, subjectId] = await Promise.all([newExercise(teacher), newExercise(teacher), newSubject(teacher, "Trigonometria")]);
  const examPayload = { title: "Nivelamento", description: null, minimumScore: 70, exerciseIds: [first.id, second.id] };
  const exam = await as(teacher, () => createMockExam(examPayload));
  const steps: StepPayload[] = [
    { id: null, kind: "theory", title: "Seno", content: null, links: [{ title: null, url: "https://example.com/aula" }] },
    { id: null, kind: "exercises", title: "Pratique", exerciseIds: [first.id, second.id] },
    { id: null, kind: "mock_exam", mockExamId: exam.id },
  ];
  const payload = { title: "Trigonometria do zero", description: null, subjectId, steps };
  const path = await as(teacher, () => createLearningPath(payload));
  return { teacher, first, second, subjectId, examPayload, exam, payload, path };
}

const read = (teacher: Person, id: string) => as(teacher, () => getLearningPath(id));

describe("learning paths and mock exams", () => {
  it("keeps the order and the identity of the steps across edits", async () => {
    const { teacher, first, second, payload, path } = await scenario();
    const [theory, practice, exam] = (await read(teacher, path.id)).steps;
    expect(exam).toMatchObject({ kind: "mock_exam", mockExam: { title: "Nivelamento", minimumScore: 70, exerciseCount: 2 } });

    const { steps } = payload;
    const edited = [
      { ...steps[1], id: practice.id, exerciseIds: [second.id, first.id] } as StepPayload,
      { ...steps[0], id: theory.id, content: "Razão entre catetos", links: [] } as StepPayload,
      { id: null, kind: "theory", title: "Cosseno", content: "x", links: [] } as StepPayload,
    ];
    await as(teacher, () => replaceLearningPath(path.id, { ...payload, steps: edited }));
    const saved = (await read(teacher, path.id)).steps;
    expect(saved.map(({ id }) => id).slice(0, 2)).toEqual([practice.id, theory.id]);
    expect(saved[0]).toMatchObject({ exercises: [{ id: second.id }, { id: first.id }] });
    expect(saved[1]).toMatchObject({ content: "Razão entre catetos", links: [] });
    expect((await operations(learningPathStepsHistory, teacher)).sort()).toEqual(
      ["delete", "insert", "insert", "insert", "insert", "update", "update"],
    );

    const changedKind = { id: theory.id, kind: "exercises", title: "x", exerciseIds: [first.id] } as StepPayload;
    await failsWith(as(teacher, () => replaceLearningPath(path.id, { ...payload, steps: [changedKind] })), 422, "unknown_steps");
  });

  it("belongs to one teacher and only accepts their content", async () => {
    const { teacher, payload, path, exam } = await scenario();
    const [other, student] = await Promise.all([register("teacher"), register("student")]);
    await failsWith(read(other, path.id), 404);
    await failsWith(as(other, () => getMockExam(exam.id)), 404);
    await failsWith(as(student, listLearningPaths), 403);
    await failsWith(as(student, listMockExams), 403);

    const [subjectId, exercise] = await Promise.all([newSubject(other, "Alheio"), newExercise(other)]);
    const foreign = await as(other, () => createMockExam({ title: "x", description: null, minimumScore: null, exerciseIds: [exercise.id] }));
    const withStep = (step: StepPayload) => as(teacher, () => createLearningPath({ ...payload, steps: [step] }));
    await failsWith(as(teacher, () => createLearningPath({ ...payload, subjectId })), 422, "unknown_subjects");
    await failsWith(withStep({ id: null, kind: "mock_exam", mockExamId: foreign.id }), 422, "unknown_mock_exams");
    await failsWith(withStep({ id: null, kind: "exercises", title: "x", exerciseIds: [exercise.id] }), 422, "unknown_exercises");
    await failsWith(
      withStep({ id: null, kind: "theory", title: "x", content: null, links: [{ title: null, url: "javascript:alert(1)" }] }),
      422,
      "invalid_input",
    );
  });

  it("travels as a file to another teacher and reuses what the owner already has", async () => {
    const { teacher, path } = await scenario();
    const file = JSON.parse(JSON.stringify(await as(teacher, () => exportLearningPath(path.id))));
    const count = async (person: Person) =>
      (await Promise.all([listMySubjects, listMyExercises, listMockExams, listLearningPaths].map((list) => as<unknown[]>(person, list)))).map((rows) => rows.length);

    await as(teacher, () => importLearningPath(file));
    expect(await count(teacher)).toEqual([1, 2, 1, 2]);

    const other = await register("teacher");
    const copy = await as(other, () => importLearningPath(file));
    expect(await count(other)).toEqual([1, 2, 1, 1]);
    expect(await as(other, () => exportLearningPath(copy.id))).toEqual(file);

    await failsWith(as(other, () => exportLearningPath(path.id)), 404);
    const broken = { ...file, exercises: file.exercises.slice(1) };
    await failsWith(as(other, () => importLearningPath(broken)), 422, "invalid_input");
    expect(await count(other)).toEqual([1, 2, 1, 1]);
  });

  it("protects content in use and drops deleted exercises", async () => {
    const { teacher, first, second, subjectId, examPayload, exam, path } = await scenario();
    await failsWith(as(teacher, () => deleteMockExam(exam.id)), 409, "in_use");
    await failsWith(as(teacher, () => deleteSubject(subjectId)), 409, "in_use");
    await failsWith(as(teacher, () => replaceMockExam(exam.id, { ...examPayload, minimumScore: 101 })), 422, "invalid_input");
    await as(teacher, () => replaceMockExam(exam.id, { ...examPayload, minimumScore: null, exerciseIds: [second.id, first.id] }));

    await as(teacher, () => deleteExercise(first.id));
    expect(await as(teacher, () => getMockExam(exam.id))).toMatchObject({
      minimumScore: null,
      exercises: [{ id: second.id }],
      paths: [{ id: path.id }],
    });
    expect((await read(teacher, path.id)).steps[1]).toMatchObject({ exercises: [{ id: second.id }] });

    await as(teacher, () => deleteLearningPath(path.id));
    await as(teacher, () => deleteMockExam(exam.id));
    expect(await as(teacher, listMockExams)).toEqual([]);

    const again = await scenario();
    await as(again.teacher, unregister);
    await failsWith(read(again.teacher, again.path.id), 403);
  });
});

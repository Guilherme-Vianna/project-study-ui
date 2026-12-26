import { describe, expect, it } from "vitest";
import { unregister } from "@/features/account/server/service";
import { listAttempts } from "@/features/attempts/server/service";
import { deleteExercise } from "@/features/exercises/server/service";
import {
  createPackage,
  deletePackage,
  getMyPackage,
  getPackage,
  getPackageExercise,
  listMyPackages,
  listPackages,
  releasePackage,
  replacePackage,
  revokePackage,
  submitPackageAttempt,
} from "@/features/packages/server/service";
import { exercisePackageReleasesHistory } from "@/server/db/schema";
import { answerText, as, choice, classroom, failsWith, newExercise, open, operations, register } from "./world";

async function scenario() {
  const { teacher, student } = await classroom();
  const mixed = await newExercise(teacher, { title: "Leitura", estimatedHours: 1, questions: [choice(), open("gato")] });
  const essay = await newExercise(teacher, { title: "Redação", estimatedHours: 2, questions: [open()] });
  const payload = { title: "Nivelamento", description: null, exerciseIds: [mixed.id, essay.id] };
  const { id } = await as(teacher, () => createPackage(payload));
  return { teacher, student, mixed, essay, payload, id };
}

describe("exercise packages", () => {
  it("reorders exercises and drops the ones that are deleted", async () => {
    const { teacher, mixed, essay, payload, id } = await scenario();
    await as(teacher, () => replacePackage(id, { ...payload, exerciseIds: [essay.id, mixed.id] }));
    expect((await as(teacher, () => getPackage(id))).exercises.map(({ title }) => title)).toEqual(["Redação", "Leitura"]);
    await as(teacher, () => deleteExercise(essay.id));
    expect((await as(teacher, () => getPackage(id))).exercises).toMatchObject([{ id: mixed.id, questionCount: 2 }]);
  });

  it("belongs to one teacher and is released only to their students", async () => {
    const { teacher, student, id } = await scenario();
    const [other, stranger] = await Promise.all([register("teacher"), register("student")]);
    const foreign = await newExercise(other);
    await failsWith(as(teacher, () => createPackage({ title: "x", description: null, exerciseIds: [foreign.id] })), 422, "unknown_exercises");
    await failsWith(as(other, () => getPackage(id)), 404);
    await failsWith(as(student, listPackages), 403);
    await failsWith(as(teacher, () => releasePackage(id, [stranger.id])), 404);
  });

  it("is visible to the student only while released", async () => {
    const { teacher, student, mixed, essay, id } = await scenario();
    await failsWith(as(student, () => getMyPackage(id)), 404);

    await as(teacher, () => releasePackage(id, [student.id]));
    expect(await as(student, listMyPackages)).toMatchObject([{ id, exerciseCount: 2, attemptedExercises: 0 }]);
    const item = await as(student, () => getMyPackage(id));
    expect(item.exercises.map(({ exercise }) => exercise.id)).toEqual([mixed.id, essay.id]);
    expect(JSON.stringify(item)).not.toMatch(/isCorrect|expectedAnswer|gato/);

    await as(teacher, () => revokePackage(id, student.id));
    expect(await as(student, listMyPackages)).toEqual([]);
    await as(teacher, () => releasePackage(id, [student.id]));
    expect(await operations(exercisePackageReleasesHistory, teacher)).toEqual(["insert", "update", "update"]);
  });

  it("records attempts in the package and blocks deleting it afterwards", async () => {
    const { teacher, student, mixed, essay, id } = await scenario();
    await as(teacher, () => releasePackage(id, [student.id]));
    const [quiz, text] = mixed.questions;
    const answers = [
      { questionId: quiz.id, selectedOptionIds: [quiz.options[0].id] },
      { questionId: text.id, answerText: "gato" },
    ];
    await failsWith(as(student, () => submitPackageAttempt(id, mixed.id, { answers: answers.slice(0, 1) })), 422, "exercise_changed");
    const attempt = await as(student, () => submitPackageAttempt(id, mixed.id, { answers }));
    await failsWith(as(student, () => submitPackageAttempt(id, mixed.id, { answers })), 409, "already_answered");
    await as(student, () => submitPackageAttempt(id, essay.id, answerText(essay, "Era uma vez")));

    expect(attempt).toMatchObject({ packageId: id, assignmentId: null, isCorrect: null, hours: 1 });
    expect(attempt.answers.map(({ isCorrect }) => isCorrect)).toEqual([false, null]);
    expect((await as(student, () => getPackageExercise(id, mixed.id))).locked).toBe(true);
    expect((await as(student, listMyPackages))[0].attemptedExercises).toBe(2);
    expect((await as(teacher, () => listAttempts({ packageId: id }))).total).toBe(2);
    await failsWith(as(teacher, () => deletePackage(id)), 409, "in_use");

    await as(teacher, unregister);
    expect(await as(student, listMyPackages)).toEqual([]);
  });
});

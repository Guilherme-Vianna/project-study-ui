import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { getAttempt, getPlanExercise, listAttempts, listMyAttempts, listPlanExercises, reviewAttempt, submitAttempt } from "@/features/attempts/server/service";
import { unregister } from "@/features/account/server/service";
import { leaveTeacher } from "@/features/enrollments/server/service";
import { deleteExercise } from "@/features/exercises/server/service";
import type { PlanPayload } from "@/features/plans/model";
import {
  assignPlan,
  createPlan,
  deletePlan,
  endAssignment,
  getAssignmentProgress,
  getMyProgress,
  getMyStudyPlan,
  getPlan,
  listActiveAssignments,
  replacePlan,
} from "@/features/plans/server/service";
import { deleteSubject } from "@/features/subjects/server/service";
import { isoDate, shiftDate } from "@/lib/dates";
import { db } from "@/server/db/client";
import { exerciseAttempts, exerciseAttemptsHistory, studyPlanAssignmentsHistory } from "@/server/db/schema";
import { answerChoice, answerText, as, classroom, enroll, failsWith, newExercise, newSubject, open, operations, optionOf, register } from "./world";

async function scenario() {
  const { teacher, student } = await classroom();
  const algebra = await newSubject(teacher, "Álgebra");
  const geometry = await newSubject(teacher, "Geometria");
  const history = await newSubject(teacher, "História");
  const quiz = await newExercise(teacher, { estimatedHours: 1.5, subjectIds: [algebra] });
  const proof = await newExercise(teacher, { title: "Pitágoras", questions: [open("Triângulos")], subjectIds: [algebra, geometry] });
  const outside = await newExercise(teacher, { title: "Revolução", questions: [open()], subjectIds: [history] });
  const payload: PlanPayload = {
    title: "ENEM",
    description: null,
    subjects: [
      { subjectId: algebra, weeklyHours: 4, weekdays: ["wednesday", "monday"] },
      { subjectId: geometry, weeklyHours: 2.5, weekdays: [] },
    ],
  };
  const { id: planId } = await as(teacher, () => createPlan(payload));
  const assignment = await as(teacher, () => assignPlan(planId, student.id));
  return { teacher, student, algebra, geometry, history, quiz, proof, outside, payload, planId, assignment };
}

describe("study plans", () => {
  it("shows the plan to the student with goals and available exercises", async () => {
    const { student, planId } = await scenario();
    const plan = await as(student, getMyStudyPlan);
    expect(plan).toMatchObject({ planId, requiredWeeklyHours: 6.5, availableExercises: 2, teacher: { firstName: "Ada" } });
    expect(plan.subjects.map(({ subject, weekdays }) => [subject.name, weekdays])).toEqual([["Álgebra", ["monday", "wednesday"]], ["Geometria", []]]);
  });

  it("rejects invalid goals and foreign subjects", async () => {
    const [teacher, other] = await Promise.all([register("teacher"), register("teacher")]);
    const [mine, foreign] = [await newSubject(teacher, "Álgebra"), await newSubject(other, "Biologia")];
    const plan = (...subjects: PlanPayload["subjects"]) => as(teacher, () => createPlan({ title: "x", description: null, subjects }));
    const goal = (subjectId: string, weeklyHours: number) => ({ subjectId, weeklyHours, weekdays: [] });
    await failsWith(plan(goal(mine, 169)), 422, "invalid_input");
    await failsWith(plan(goal(mine, 1), goal(mine, 2)), 422, "invalid_input");
    await failsWith(plan(goal(foreign, 1)), 422, "unknown_subjects");
  });

  it("allows one active plan per student, even across teachers and simultaneous requests", async () => {
    const { teacher, student, planId } = await scenario();
    const other = await register("teacher");
    await enroll(other, student);
    const foreign = await as(other, () => createPlan({ title: "Biologia", description: null, subjects: [] }));
    await failsWith(as(other, () => assignPlan(foreign.id, student.id)), 409, "already_assigned");
    await failsWith(as(other, () => getPlan(planId)), 404);

    const second = await register("student");
    await failsWith(as(teacher, () => assignPlan(planId, second.id)), 404);
    await enroll(teacher, second);
    const results = await as(teacher, () => Promise.allSettled([assignPlan(planId, second.id), assignPlan(planId, second.id)]));
    expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await as(teacher, listActiveAssignments)).toHaveLength(2);
  });

  it("keeps progress when an assignment ends and frees the student", async () => {
    const { teacher, student, proof, planId, assignment } = await scenario();
    await as(student, () => submitAttempt(proof.id, answerText(proof, "a", 1)));
    await as(teacher, () => endAssignment(planId, assignment.id));

    await failsWith(as(student, getMyStudyPlan), 404);
    expect((await as(teacher, () => getAssignmentProgress(planId, assignment.id))).totalAttempts).toBe(1);
    await as(teacher, () => assignPlan(planId, student.id));
    expect(await operations(studyPlanAssignmentsHistory, teacher)).toEqual(["insert", "update", "insert"]);
  });

  it("ends the plan together with the enrollment", async () => {
    const { teacher, student } = await scenario();
    await as(student, () => leaveTeacher(teacher.id));
    await failsWith(as(student, getMyStudyPlan), 404);
    expect(await as(teacher, listActiveAssignments)).toEqual([]);
  });

  it("protects what is in use from deletion", async () => {
    const { teacher, student, algebra, proof, planId } = await scenario();
    await as(student, () => submitAttempt(proof.id, answerText(proof, "a", 1)));
    await failsWith(as(teacher, () => deletePlan(planId)), 409, "in_use");
    await failsWith(as(teacher, () => deleteSubject(algebra)), 409, "in_use");
    await failsWith(as(teacher, () => deleteExercise(proof.id)), 409, "in_use");
    const draft = await as(teacher, () => createPlan({ title: "Rascunho", description: null, subjects: [] }));
    await as(teacher, () => deletePlan(draft.id));
  });

  it("purges plans and attempts when both sides unregister", async () => {
    const { teacher, student, proof } = await scenario();
    await as(student, () => submitAttempt(proof.id, answerText(proof, "a", 1)));
    await as(teacher, unregister);
    expect(await operations(exerciseAttemptsHistory, teacher)).toEqual(["delete"]);
    await as(student, unregister);
  });
});

describe("attempts", () => {
  let world: Awaited<ReturnType<typeof scenario>>;
  beforeAll(async () => {
    world = await scenario();
  });

  it("lists only the plan's exercises and never leaks answers", async () => {
    const { student, quiz, proof, outside } = world;
    const entries = await as(student, listPlanExercises);
    expect(entries.map(({ exercise }) => exercise.id)).toEqual([quiz.id, proof.id]);
    expect(JSON.stringify(entries)).not.toMatch(/isCorrect|expectedAnswer|Triângulos/);
    await failsWith(as(student, () => getPlanExercise(outside.id)), 404);
  });

  it("grades multiple choice and accepts a single attempt, even simultaneous", async () => {
    const { student, quiz } = world;
    const results = await as(student, () =>
      Promise.allSettled([submitAttempt(quiz.id, answerChoice(quiz, false)), submitAttempt(quiz.id, answerChoice(quiz, false))]),
    );
    expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    await failsWith(as(student, () => submitAttempt(quiz.id, answerChoice(quiz, true))), 409, "already_answered");

    const [attempt] = await as(student, () => listMyAttempts(quiz.id));
    expect(attempt).toMatchObject({ isCorrect: false, hours: 1.5, reviewStatus: "pending" });
    expect(attempt.answers[0].correctOptionIds).toEqual([optionOf(quiz, true)]);
    expect(await as(student, () => getPlanExercise(quiz.id))).toMatchObject({ locked: true, attemptsCount: 1 });
  });

  it("repeats open answers and requires time when there is no estimate", async () => {
    const { student, proof } = world;
    await failsWith(as(student, () => submitAttempt(proof.id, answerText(proof, "a"))), 422, "hours_required");
    await as(student, () => submitAttempt(proof.id, answerText(proof, "primeira", 2)));
    await as(student, () => submitAttempt(proof.id, answerText(proof, "segunda", 0.5)));
    const attempts = await as(student, () => listMyAttempts(proof.id));
    expect(attempts.map(({ answers }) => answers[0].answerText)).toEqual(["segunda", "primeira"]);
  });

  it("rejects answers that do not match the exercise", async () => {
    const { student, teacher, proof } = world;
    const questionId = proof.questions[0].id;
    const unknown = "00000000-0000-7000-8000-000000000000";
    const send = (answers: Parameters<typeof submitAttempt>[1]["answers"]) => as(student, () => submitAttempt(proof.id, { answers, spentHours: 1 }));
    await failsWith(send([{ questionId }]), 422);
    await failsWith(send([{ questionId, answerText: "x", selectedOptionIds: [unknown] }]), 422);
    await failsWith(send([{ questionId: unknown, answerText: "x" }]), 422, "exercise_changed");
    await failsWith(as(teacher, () => submitAttempt(proof.id, answerText(proof, "x", 1))), 403);
  });

  it("lets only the exercise owner review", async () => {
    const { teacher, student, proof } = world;
    const other = await register("teacher");
    const attempt = await as(student, () => submitAttempt(proof.id, answerText(proof, "revisar", 1)));

    await failsWith(as(other, () => reviewAttempt(attempt.id, "approved", null)), 404);
    expect((await as(other, () => listAttempts({}))).total).toBe(0);
    await as(teacher, () => reviewAttempt(attempt.id, "approved", "Muito bem"));

    expect(await as(teacher, () => getAttempt(attempt.id))).toMatchObject({ reviewStatus: "approved", feedback: "Muito bem", reviewedAt: expect.any(String) });
    const approved = await as(teacher, () => listAttempts({ reviewStatus: "approved", studentId: student.id }, { limit: 1 }));
    expect(approved).toMatchObject({ total: 1, items: [{ id: attempt.id }] });
  });

  it("sums hours per subject and week, and follows plan edits", async () => {
    const { teacher, student, quiz, proof, history, payload, planId, assignment } = await scenario();
    await as(student, () => submitAttempt(quiz.id, answerChoice(quiz, true)));
    const old = await as(student, () => submitAttempt(proof.id, answerText(proof, "a", 3)));
    await as(student, () => submitAttempt(proof.id, answerText(proof, "b", 1)));
    await db().update(exerciseAttempts).set({ submittedAt: new Date(Date.now() - 7 * 86_400_000) }).where(eq(exerciseAttempts.id, old.id));

    const progress = await as(student, () => getMyProgress());
    expect(progress).toMatchObject({ requiredWeeklyHours: 6.5, completedHours: 5.5, weekCompletedHours: 2.5, attemptedExercises: 2, totalAttempts: 3, pendingReviews: 3 });
    expect(new Date(progress.weekStart).getUTCDay()).toBe(1);
    expect(progress.subjects.map((s) => [s.weekCompletedHours, s.weekRemainingHours, s.totalCompletedHours])).toEqual([[2.5, 1.5, 5.5], [1, 1.5, 4]]);
    expect(await as(teacher, () => getAssignmentProgress(planId, assignment.id))).toEqual(progress);
    const lastWeek = await as(student, () => getMyProgress(shiftDate(isoDate(new Date()), -7)));
    expect(lastWeek.weekCompletedHours).toBe(3);

    await as(teacher, () => replacePlan(planId, { ...payload, subjects: [{ subjectId: history, weeklyHours: 3, weekdays: [] }] }));
    expect(await as(student, () => getMyProgress())).toMatchObject({ availableExercises: 1, completedHours: 5.5, subjects: [{ totalCompletedHours: 0 }] });
  });
});

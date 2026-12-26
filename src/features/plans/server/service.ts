import "server-only";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { requireEnrollment } from "@/features/enrollments/server/service";
import { missingSubjects } from "@/features/subjects/server/service";
import { isoDate, shiftDate, weekStart } from "@/lib/dates";
import { requireStudent, requireTeacher } from "@/server/auth/current-user";
import { db } from "@/server/db/client";
import { exerciseAttempts, exercises, exerciseSubjects, studyPlanAssignments, studyPlans, studyPlanSubjects } from "@/server/db/schema";
import { isUniqueViolation, write, type UnitOfWork } from "@/server/db/unit-of-work";
import { conflict, notFound, unprocessable } from "@/server/errors";
import * as input from "@/server/input";
import { service } from "@/server/service";
import { PLAN_LIMITS, WEEKDAYS, type PlanPayload } from "../model";
import type { Assignment, PlanSubject, Progress, StudentStudyPlan, StudyPlan } from "../types";
import { availableInPlan, requireActiveAssignment } from "./assignments";

const weekdayValues = WEEKDAYS.map(({ value }) => value);

/** Hours have 2 decimals: summing in cents avoids float noise such as 0.30000000000000004. */
const sumHours = (values: number[]) => values.reduce((total, value) => total + Math.round(value * 100), 0) / 100;

const planInput = z.object({
  title: input.requiredText(PLAN_LIMITS.title),
  description: z.string().max(PLAN_LIMITS.description).nullable(),
  subjects: z
    .array(
      z.object({
        subjectId: input.id,
        weeklyHours: input.hours,
        weekdays: input.distinct(z.enum(weekdayValues), { max: 7 }),
      }),
    )
    .max(PLAN_LIMITS.subjects)
    .refine((items) => new Set(items.map(({ subjectId }) => subjectId)).size === items.length, "Subjects must be distinct")
    .refine((items) => sumHours(items.map(({ weeklyHours }) => weeklyHours)) <= PLAN_LIMITS.weeklyHours, "Too many weekly hours"),
});

type PlanInput = z.output<typeof planInput>;

function loadPlans(where: ReturnType<typeof and>) {
  return db().query.studyPlans.findMany({
    where,
    with: { teacher: true, subjects: { orderBy: studyPlanSubjects.id, with: { subject: true } } },
    orderBy: studyPlans.id,
  });
}

type PlanAggregate = Awaited<ReturnType<typeof loadPlans>>[number];

async function findPlan(where: ReturnType<typeof and>) {
  const [plan] = await loadPlans(where);
  if (!plan) throw notFound("Study plan");
  return plan;
}

const findOwnedPlan = (teacherId: string, planId: string) =>
  findPlan(and(eq(studyPlans.id, input.id.parse(planId)), eq(studyPlans.teacherId, teacherId)));

function toPlanSubject({ subject, weeklyHours, weekdays }: PlanAggregate["subjects"][number]): PlanSubject {
  return {
    subject: { id: subject.id, name: subject.name },
    weeklyHours,
    weekdays: weekdays.map((day) => weekdayValues[day - 1]),
  };
}

const requiredHours = (plan: PlanAggregate) => sumHours(plan.subjects.map(({ weeklyHours }) => weeklyHours));

function toPlan(plan: PlanAggregate): StudyPlan {
  return {
    id: plan.id,
    title: plan.title,
    description: plan.description,
    requiredWeeklyHours: requiredHours(plan),
    subjects: plan.subjects.map(toPlanSubject),
    createdAt: plan.createdAt.toISOString(),
    updatedAt: plan.updatedAt.toISOString(),
  };
}

function toAssignment(row: typeof studyPlanAssignments.$inferSelect): Assignment {
  return {
    id: row.id,
    planId: row.planId,
    studentId: row.studentId,
    endedAt: row.endedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

const countAvailable = (planId: string) => db().$count(exercises, availableInPlan(planId));

async function syncSubjects(uow: UnitOfWork, planId: string, existing: PlanAggregate["subjects"], wanted: PlanInput["subjects"]) {
  const bySubject = new Map(existing.map((item) => [item.subjectId, item]));
  const keep = new Set(wanted.map(({ subjectId }) => subjectId));
  await uow.deleteIds(studyPlanSubjects, existing.filter(({ subjectId }) => !keep.has(subjectId)).map(({ id }) => id));
  const added = [];
  for (const { subjectId, weeklyHours, weekdays } of wanted) {
    const fields = { weeklyHours, weekdays: weekdays.map((day) => weekdayValues.indexOf(day) + 1).sort() };
    const current = bySubject.get(subjectId);
    if (current) await uow.update(studyPlanSubjects, current, fields);
    else added.push({ planId, subjectId, ...fields });
  }
  await uow.insertMany(studyPlanSubjects, added);
}

async function parsePlan(teacherId: string, payload: PlanPayload) {
  const data = planInput.parse(payload);
  if (await missingSubjects(teacherId, data.subjects.map(({ subjectId }) => subjectId))) throw unprocessable("unknown_subjects");
  return data;
}

export const listMyPlans = service(async (): Promise<StudyPlan[]> => {
  const teacher = await requireTeacher();
  return (await loadPlans(eq(studyPlans.teacherId, teacher.id))).map(toPlan);
});

export const getPlan = service(async (planId: string): Promise<StudyPlan> => {
  const teacher = await requireTeacher();
  return toPlan(await findOwnedPlan(teacher.id, planId));
});

export const createPlan = service(async (payload: PlanPayload): Promise<{ id: string }> => {
  const teacher = await requireTeacher();
  const { title, description, subjects } = await parsePlan(teacher.id, payload);
  return write(teacher.firebaseUid, async (uow) => {
    const { id } = await uow.insert(studyPlans, { teacherId: teacher.id, title, description });
    await syncSubjects(uow, id, [], subjects);
    return { id };
  });
});

export const replacePlan = service(async (planId: string, payload: PlanPayload): Promise<{ id: string }> => {
  const teacher = await requireTeacher();
  const plan = await findOwnedPlan(teacher.id, planId);
  const { title, description, subjects } = await parsePlan(teacher.id, payload);
  await write(teacher.firebaseUid, async (uow) => {
    await uow.update(studyPlans, plan, { title, description });
    await syncSubjects(uow, plan.id, plan.subjects, subjects);
  });
  return { id: plan.id };
});

export const deletePlan = service(async (planId: string): Promise<void> => {
  const teacher = await requireTeacher();
  const plan = await findOwnedPlan(teacher.id, planId);
  if (await db().$count(studyPlanAssignments, eq(studyPlanAssignments.planId, plan.id))) throw conflict("in_use");
  await write(teacher.firebaseUid, async (uow) => {
    await uow.delete(studyPlanSubjects, eq(studyPlanSubjects.planId, plan.id));
    await uow.deleteIds(studyPlans, [plan.id]);
  });
});

/** Active assignments of every plan of the teacher, in one query. */
export const listActiveAssignments = service(async (): Promise<Assignment[]> => {
  const teacher = await requireTeacher();
  const rows = await db()
    .select({ assignment: studyPlanAssignments })
    .from(studyPlanAssignments)
    .innerJoin(studyPlans, eq(studyPlans.id, studyPlanAssignments.planId))
    .where(and(eq(studyPlans.teacherId, teacher.id), isNull(studyPlanAssignments.endedAt)))
    .orderBy(studyPlanAssignments.id);
  return rows.map(({ assignment }) => toAssignment(assignment));
});

export const assignPlan = service(async (planId: string, studentId: string): Promise<Assignment> => {
  const teacher = await requireTeacher();
  const plan = await findOwnedPlan(teacher.id, planId);
  await requireEnrollment(teacher.id, studentId);
  try {
    return await write(teacher.firebaseUid, async (uow) => toAssignment(await uow.insert(studyPlanAssignments, { planId: plan.id, studentId })));
  } catch (error) {
    if (isUniqueViolation(error)) throw conflict("already_assigned");
    throw error;
  }
});

async function findOwnedAssignment(planId: string, assignmentId: string) {
  const teacher = await requireTeacher();
  const [row] = await db()
    .select({ assignment: studyPlanAssignments })
    .from(studyPlanAssignments)
    .innerJoin(studyPlans, eq(studyPlans.id, studyPlanAssignments.planId))
    .where(
      and(
        eq(studyPlanAssignments.id, input.id.parse(assignmentId)),
        eq(studyPlans.id, input.id.parse(planId)),
        eq(studyPlans.teacherId, teacher.id),
      ),
    );
  if (!row) throw notFound("Assignment");
  return { teacher, assignment: row.assignment };
}

export const endAssignment = service(async (planId: string, assignmentId: string): Promise<void> => {
  const { teacher, assignment } = await findOwnedAssignment(planId, assignmentId);
  if (!assignment.endedAt) await write(teacher.firebaseUid, (uow) => uow.update(studyPlanAssignments, assignment, { endedAt: new Date() }));
});

async function progressOf(assignment: { id: string; planId: string }, weekOf: string | undefined): Promise<Progress> {
  const start = weekStart(weekOf ? z.iso.date().parse(weekOf) : isoDate(new Date()));
  const end = shiftDate(start, 6);
  const [plan, attempts, availableExercises] = await Promise.all([
    findPlan(eq(studyPlans.id, assignment.planId)),
    db().select().from(exerciseAttempts).where(eq(exerciseAttempts.assignmentId, assignment.id)),
    countAvailable(assignment.planId),
  ]);
  const exerciseIds = [...new Set(attempts.map(({ exerciseId }) => exerciseId))];
  const links = exerciseIds.length
    ? await db().select().from(exerciseSubjects).where(inArray(exerciseSubjects.exerciseId, exerciseIds))
    : [];
  const taggedWith = new Set(links.map(({ exerciseId, subjectId }) => `${exerciseId}:${subjectId}`));
  const inWeek = attempts.filter(({ submittedAt }) => {
    const day = isoDate(submittedAt);
    return start <= day && day <= end;
  });
  const hoursOf = (items: typeof attempts, subjectId?: string) =>
    sumHours(items.filter(({ exerciseId }) => !subjectId || taggedWith.has(`${exerciseId}:${subjectId}`)).map(({ hours }) => hours));

  return {
    assignmentId: assignment.id,
    weekStart: start,
    weekEnd: end,
    requiredWeeklyHours: requiredHours(plan),
    weekCompletedHours: hoursOf(inWeek),
    completedHours: hoursOf(attempts),
    availableExercises,
    attemptedExercises: exerciseIds.length,
    totalAttempts: attempts.length,
    pendingReviews: attempts.filter(({ reviewStatus }) => reviewStatus === "pending").length,
    approvedAttempts: attempts.filter(({ reviewStatus }) => reviewStatus === "approved").length,
    subjects: plan.subjects.map((item) => {
      const weekCompletedHours = hoursOf(inWeek, item.subjectId);
      return {
        ...toPlanSubject(item),
        weekCompletedHours,
        weekRemainingHours: Math.max(sumHours([item.weeklyHours, -weekCompletedHours]), 0),
        totalCompletedHours: hoursOf(attempts, item.subjectId),
      };
    }),
  };
}

export const getAssignmentProgress = service(async (planId: string, assignmentId: string, weekOf?: string): Promise<Progress> => {
  const { assignment } = await findOwnedAssignment(planId, assignmentId);
  return progressOf(assignment, weekOf);
});

export const getMyProgress = service(async (weekOf?: string): Promise<Progress> => {
  const student = await requireStudent();
  return progressOf(await requireActiveAssignment(student.id), weekOf);
});

export const getMyStudyPlan = service(async (): Promise<StudentStudyPlan> => {
  const student = await requireStudent();
  const assignment = await requireActiveAssignment(student.id);
  const [plan, availableExercises] = await Promise.all([
    findPlan(eq(studyPlans.id, assignment.planId)),
    countAvailable(assignment.planId),
  ]);
  return {
    assignmentId: assignment.id,
    assignedAt: assignment.createdAt.toISOString(),
    teacher: { id: plan.teacher.id, firstName: plan.teacher.firstName, lastName: plan.teacher.lastName },
    planId: plan.id,
    title: plan.title,
    description: plan.description,
    requiredWeeklyHours: requiredHours(plan),
    availableExercises,
    subjects: plan.subjects.map(toPlanSubject),
  };
});

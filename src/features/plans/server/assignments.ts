import "server-only";
import { and, eq, exists, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { exercises, exerciseSubjects, studyPlanAssignments, studyPlans, studyPlanSubjects } from "@/server/db/schema";
import type { UnitOfWork } from "@/server/db/unit-of-work";
import { notFound } from "@/server/errors";

export async function requireActiveAssignment(studentId: string) {
  const [assignment] = await db()
    .select()
    .from(studyPlanAssignments)
    .where(and(eq(studyPlanAssignments.studentId, studentId), isNull(studyPlanAssignments.endedAt)));
  if (!assignment) throw notFound("Active study plan");
  return assignment;
}

/** Ending keeps the assignment and its attempts as history. */
export async function endActiveAssignment(uow: UnitOfWork, teacherId: string, studentId: string) {
  const plans = uow.tx.select({ id: studyPlans.id }).from(studyPlans).where(eq(studyPlans.teacherId, teacherId));
  const active = await uow.tx
    .select()
    .from(studyPlanAssignments)
    .where(
      and(
        eq(studyPlanAssignments.studentId, studentId),
        isNull(studyPlanAssignments.endedAt),
        inArray(studyPlanAssignments.planId, plans),
      ),
    );
  for (const assignment of active) await uow.update(studyPlanAssignments, assignment, { endedAt: new Date() });
}

/** A plan offers every exercise that shares one of its subjects, computed live. */
export function availableInPlan(planId: string) {
  return exists(
    db()
      .select({ one: sql`1` })
      .from(exerciseSubjects)
      .innerJoin(studyPlanSubjects, eq(studyPlanSubjects.subjectId, exerciseSubjects.subjectId))
      .where(and(eq(exerciseSubjects.exerciseId, exercises.id), eq(studyPlanSubjects.planId, planId))),
  );
}

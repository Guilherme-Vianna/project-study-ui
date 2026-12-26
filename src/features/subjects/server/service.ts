import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { requireTeacher } from "@/server/auth/current-user";
import { db } from "@/server/db/client";
import { exerciseSubjects, learningPaths, studyPlanSubjects, subjects } from "@/server/db/schema";
import { isUniqueViolation, write } from "@/server/db/unit-of-work";
import { conflict, notFound } from "@/server/errors";
import * as input from "@/server/input";
import { service } from "@/server/service";
import type { Subject } from "../types";
import { SUBJECT_DESCRIPTION_MAX, SUBJECT_NAME_MAX, type SubjectPayload } from "../validation";

type SubjectRow = typeof subjects.$inferSelect;

const subjectInput = z.object({
  name: input.requiredText(SUBJECT_NAME_MAX),
  description: z.string().max(SUBJECT_DESCRIPTION_MAX).nullable(),
});

function toSubject({ id, name, description, createdAt, updatedAt }: SubjectRow): Subject {
  return { id, name, description, createdAt: createdAt.toISOString(), updatedAt: updatedAt.toISOString() };
}

async function findOwned(teacherId: string, subjectId: string) {
  const [subject] = await db()
    .select()
    .from(subjects)
    .where(and(eq(subjects.id, input.id.parse(subjectId)), eq(subjects.teacherId, teacherId)));
  if (!subject) throw notFound("Subject");
  return subject;
}

async function ensureNameAvailable(teacherId: string, name: string) {
  const [taken] = await db()
    .select({ id: subjects.id })
    .from(subjects)
    .where(and(eq(subjects.teacherId, teacherId), eq(sql`lower(${subjects.name})`, sql`lower(${name})`)))
    .limit(1);
  if (taken) throw conflict("name_taken");
}

const nameConflict = (error: unknown) => (isUniqueViolation(error) ? conflict("name_taken") : error);

export async function missingSubjects(teacherId: string, ids: string[]) {
  if (ids.length === 0) return false;
  const found = await db()
    .select({ id: subjects.id })
    .from(subjects)
    .where(and(eq(subjects.teacherId, teacherId), inArray(subjects.id, ids)));
  return found.length < ids.length;
}

export const listMySubjects = service(async (): Promise<Subject[]> => {
  const teacher = await requireTeacher();
  const rows = await db().select().from(subjects).where(eq(subjects.teacherId, teacher.id)).orderBy(sql`lower(${subjects.name})`);
  return rows.map(toSubject);
});

export const createSubject = service(async (payload: SubjectPayload): Promise<Subject> => {
  const teacher = await requireTeacher();
  const data = subjectInput.parse(payload);
  await ensureNameAvailable(teacher.id, data.name);
  try {
    return await write(teacher.firebaseUid, async (uow) => toSubject(await uow.insert(subjects, { teacherId: teacher.id, ...data })));
  } catch (error) {
    throw nameConflict(error);
  }
});

export const updateSubject = service(async (subjectId: string, payload: SubjectPayload): Promise<Subject> => {
  const teacher = await requireTeacher();
  const data = subjectInput.parse(payload);
  const subject = await findOwned(teacher.id, subjectId);
  if (data.name.toLowerCase() !== subject.name.toLowerCase()) await ensureNameAvailable(teacher.id, data.name);
  try {
    await write(teacher.firebaseUid, (uow) => uow.update(subjects, subject, data));
  } catch (error) {
    throw nameConflict(error);
  }
  return toSubject(await findOwned(teacher.id, subject.id));
});

export const deleteSubject = service(async (subjectId: string): Promise<void> => {
  const teacher = await requireTeacher();
  const subject = await findOwned(teacher.id, subjectId);
  if (await db().$count(studyPlanSubjects, eq(studyPlanSubjects.subjectId, subject.id))) throw conflict("in_use");
  if (await db().$count(learningPaths, eq(learningPaths.subjectId, subject.id))) throw conflict("in_use");
  await write(teacher.firebaseUid, async (uow) => {
    await uow.delete(exerciseSubjects, eq(exerciseSubjects.subjectId, subject.id));
    await uow.deleteIds(subjects, [subject.id]);
  });
});

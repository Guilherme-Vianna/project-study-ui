import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { toProfile } from "@/features/account/server/service";
import type { Profile } from "@/features/account/types";
import { endActiveAssignment } from "@/features/plans/server/assignments";
import { requireStudent, requireTeacher, requireUser } from "@/server/auth/current-user";
import { db } from "@/server/db/client";
import { enrollments, students, teacherInvites, teachers } from "@/server/db/schema";
import { isUniqueViolation, write } from "@/server/db/unit-of-work";
import { AppError, conflict, notFound } from "@/server/errors";
import * as input from "@/server/input";
import { service } from "@/server/service";
import type { Invite, InvitePreview, TeacherPublic } from "../types";

type InviteRow = typeof teacherInvites.$inferSelect;

const publicTeacher = { id: teachers.id, firstName: teachers.firstName, lastName: teachers.lastName };
const futureDate = z.iso
  .datetime({ offset: true })
  .refine((value) => Date.parse(value) > Date.now(), "Must be in the future")
  .nullable();

const isActive = ({ revokedAt, expiresAt }: InviteRow) => !revokedAt && (!expiresAt || expiresAt.getTime() > Date.now());

function toInvite(row: InviteRow): Invite {
  return {
    id: row.id,
    token: row.token,
    expiresAt: row.expiresAt?.toISOString() ?? null,
    revokedAt: row.revokedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    isActive: isActive(row),
  };
}

async function findActiveInvite(token: string) {
  const [invite] = await db().select().from(teacherInvites).where(eq(teacherInvites.token, token));
  if (!invite) throw notFound("Invite");
  if (!isActive(invite)) throw new AppError(410, "gone", "Invite has expired or was revoked");
  return invite;
}

export async function requireEnrollment(teacherId: string, studentId: string) {
  const [enrollment] = await db()
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.teacherId, teacherId), eq(enrollments.studentId, input.id.parse(studentId))));
  if (!enrollment) throw notFound("Enrollment");
  return enrollment;
}

export const createInvite = service(async (expiresAt: string | null): Promise<Invite> => {
  const teacher = await requireTeacher();
  const expiration = futureDate.parse(expiresAt);
  return write(teacher.firebaseUid, async (uow) =>
    toInvite(
      await uow.insert(teacherInvites, {
        teacherId: teacher.id,
        token: randomBytes(32).toString("base64url"),
        expiresAt: expiration ? new Date(expiration) : null,
      }),
    ),
  );
});

export const listMyInvites = service(async (): Promise<Invite[]> => {
  const teacher = await requireTeacher();
  const rows = await db().select().from(teacherInvites).where(eq(teacherInvites.teacherId, teacher.id)).orderBy(teacherInvites.id);
  return rows.map(toInvite);
});

export const revokeInvite = service(async (inviteId: string): Promise<void> => {
  const teacher = await requireTeacher();
  const [invite] = await db()
    .select()
    .from(teacherInvites)
    .where(and(eq(teacherInvites.id, input.id.parse(inviteId)), eq(teacherInvites.teacherId, teacher.id)));
  if (!invite) throw notFound("Invite");
  if (!invite.revokedAt) await write(teacher.firebaseUid, (uow) => uow.update(teacherInvites, invite, { revokedAt: new Date() }));
});

export const previewInvite = service(async (token: string): Promise<InvitePreview> => {
  await requireUser();
  const invite = await findActiveInvite(token);
  const [teacher] = await db().select(publicTeacher).from(teachers).where(eq(teachers.id, invite.teacherId));
  return { teacher, expiresAt: invite.expiresAt?.toISOString() ?? null };
});

export const acceptInvite = service(async (token: string): Promise<void> => {
  const student = await requireStudent();
  const invite = await findActiveInvite(token);
  try {
    await write(student.firebaseUid, (uow) =>
      uow.insert(enrollments, { teacherId: invite.teacherId, studentId: student.id, inviteId: invite.id }),
    );
  } catch (error) {
    if (isUniqueViolation(error)) throw conflict("already_enrolled");
    throw error;
  }
});

export const listMyStudents = service(async (): Promise<Profile[]> => {
  const teacher = await requireTeacher();
  const rows = await db()
    .select({ student: students })
    .from(enrollments)
    .innerJoin(students, eq(students.id, enrollments.studentId))
    .where(eq(enrollments.teacherId, teacher.id))
    .orderBy(enrollments.id);
  return rows.map(({ student }) => toProfile(student));
});

export const listMyTeachers = service(async (): Promise<TeacherPublic[]> => {
  const student = await requireStudent();
  return db()
    .select(publicTeacher)
    .from(enrollments)
    .innerJoin(teachers, eq(teachers.id, enrollments.teacherId))
    .where(eq(enrollments.studentId, student.id))
    .orderBy(enrollments.id);
});

async function endEnrollment(actor: string, teacherId: string, studentId: string) {
  const enrollment = await requireEnrollment(teacherId, studentId);
  await write(actor, async (uow) => {
    await endActiveAssignment(uow, teacherId, studentId);
    await uow.deleteIds(enrollments, [enrollment.id]);
  });
}

export const removeStudent = service(async (studentId: string): Promise<void> => {
  const teacher = await requireTeacher();
  await endEnrollment(teacher.firebaseUid, teacher.id, studentId);
});

export const leaveTeacher = service(async (teacherId: string): Promise<void> => {
  const student = await requireStudent();
  await endEnrollment(student.firebaseUid, input.id.parse(teacherId), student.id);
});

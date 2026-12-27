import "server-only";
import { and, eq } from "drizzle-orm";
import { ROLE_COPY, type Role } from "@/features/account/roles";
import { personName } from "@/lib/people";
import { canActAs, findActedUser, getActedUser } from "@/server/auth/acting-as";
import { getSignedInUser } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { enrollments, students, teachers } from "@/server/db/schema";
import { notFound, unauthorized } from "@/server/errors";
import { service } from "@/server/service";
import type { ActingOptions, ActingPerson } from "../types";

async function requireDeveloper() {
  if (!canActAs()) throw notFound("Acting as");
  const user = await getSignedInUser();
  if (!user) throw unauthorized();
  return user;
}

type Row = { uid: string; firstName: string | null; lastName: string | null };

const toPerson = ({ uid, ...names }: Row, role: Role, isMyStudent: boolean): ActingPerson => ({
  uid,
  name: personName(names) || `${ROLE_COPY[role].label} sem nome`,
  role,
  isMyStudent,
});

/** Everyone in the database except who signed in, starting with their own students. */
export const listActingOptions = service(async (): Promise<ActingOptions> => {
  const me = await requireDeveloper();
  const columns = <T extends typeof teachers | typeof students>(table: T) => ({ uid: table.firebaseUid, firstName: table.firstName, lastName: table.lastName });
  const [acted, teacherRows, studentRows, mine] = await Promise.all([
    getActedUser(),
    db().select(columns(teachers)).from(teachers).orderBy(teachers.firstName, teachers.id),
    db().select(columns(students)).from(students).orderBy(students.firstName, students.id),
    db()
      .select({ uid: students.firebaseUid })
      .from(enrollments)
      .innerJoin(students, eq(students.id, enrollments.studentId))
      .innerJoin(teachers, and(eq(teachers.id, enrollments.teacherId), eq(teachers.firebaseUid, me.uid))),
  ]);
  const myStudents = new Set(mine.map(({ uid }) => uid));
  const people = [
    ...studentRows.map((row) => toPerson(row, "student", myStudents.has(row.uid))).sort((a, b) => Number(b.isMyStudent) - Number(a.isMyStudent)),
    ...teacherRows.map((row) => toPerson(row, "teacher", false)),
  ].filter(({ uid }) => uid !== me.uid);
  return { current: people.find(({ uid }) => uid === acted?.uid) ?? null, people };
});

export const checkActingAs = service(async (uid: string): Promise<void> => {
  await requireDeveloper();
  if (!(await findActedUser(uid))) throw notFound("Person");
});

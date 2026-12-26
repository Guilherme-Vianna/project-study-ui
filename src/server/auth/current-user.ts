import "server-only";
import { eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/server/db/client";
import { students, teachers } from "@/server/db/schema";
import { forbidden, unauthorized } from "@/server/errors";
import { getSessionUser } from "./session";

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) throw unauthorized();
  return user;
}

/** Memoized per request: a page that calls several services checks the profile only once. */
export const requireTeacher = cache(async () => {
  const { uid } = await requireUser();
  const [teacher] = await db().select().from(teachers).where(eq(teachers.firebaseUid, uid));
  if (!teacher) throw forbidden("Only teachers can perform this action");
  return teacher;
});

export const requireStudent = cache(async () => {
  const { uid } = await requireUser();
  const [student] = await db().select().from(students).where(eq(students.firebaseUid, uid));
  if (!student) throw forbidden("Only students can perform this action");
  return student;
});

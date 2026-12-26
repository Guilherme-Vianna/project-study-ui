import "server-only";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getClaims, setClaims, type Claims } from "@/server/auth/identity";
import { requireUser } from "@/server/auth/current-user";
import { db } from "@/server/db/client";
import { students, teachers } from "@/server/db/schema";
import { write, type UnitOfWork } from "@/server/db/unit-of-work";
import { conflict, notFound } from "@/server/errors";
import { requiredText } from "@/server/input";
import { service } from "@/server/service";
import { deleteObjects } from "@/server/storage";
import { digitsOnly, MIN_BIRTH_DATE, PROFILE_FIELDS, splitDisplayName, type ProfilePayload } from "../fields";
import { isRole, type Role } from "../roles";
import type { Account, Profile } from "../types";
import { purgeStudent, purgeTeacher } from "./purge";
import { isoDate } from "@/lib/dates";

type ProfileRow = typeof teachers.$inferSelect;

const tables = { teacher: teachers, student: students };

const profileInput = z.object({
  firstName: requiredText(100).optional(),
  lastName: requiredText(150).optional(),
  birthDate: z.iso
    .date()
    .refine((value) => value >= MIN_BIRTH_DATE && value <= isoDate(new Date()), "Birth date out of range")
    .optional(),
  postalCode: z.string().transform((value) => value.replace(/[-.\s]/g, "")).pipe(z.string().regex(/^\d{8}$/)).optional(),
  mobilePhone: z
    .string()
    .transform((value) => {
      const digits = digitsOnly(value);
      return digits.length === 11 ? `55${digits}` : digits;
    })
    .pipe(z.string().regex(/^55[1-9][1-9]9\d{8}$/))
    .transform((value) => `+${value}`)
    .optional(),
});

export function toProfile(row: ProfileRow): Profile {
  const missingFields = PROFILE_FIELDS.filter((field) => row[field] === null);
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    missingFields,
    profileComplete: missingFields.length === 0,
  };
}

async function findProfiles(uid: string, source: Pick<ReturnType<typeof db>, "select"> = db()) {
  const [teacher] = await source.select().from(teachers).where(eq(teachers.firebaseUid, uid));
  const [student] = teacher ? [] : await source.select().from(students).where(eq(students.firebaseUid, uid));
  return { teacher: teacher ?? null, student: student ?? null };
}

export const getMyAccount = service(async (): Promise<Account> => {
  const { uid, email, name } = await requireUser();
  const { teacher, student } = await findProfiles(uid);
  return {
    uid,
    email,
    name,
    role: teacher ? "teacher" : student ? "student" : null,
    teacher: teacher && toProfile(teacher),
    student: student && toProfile(student),
  };
});

/**
 * Firebase and Postgres cannot share a transaction: the claim is written last, inside the transaction, so its failure
 * rolls the row back; if the commit itself fails, the previous claims are restored.
 */
async function writeWithClaims<T>(uid: string, work: (uow: UnitOfWork, claims: Claims) => Promise<{ result: T; claims: Claims }>) {
  const previous = await getClaims(uid);
  let claimsWritten = false;
  try {
    return await write(uid, async (uow) => {
      const { result, claims } = await work(uow, previous);
      await setClaims(uid, claims);
      claimsWritten = true;
      return result;
    });
  } catch (error) {
    if (claimsWritten) await setClaims(uid, previous);
    throw error;
  }
}

export const registerProfile = service(async (role: Role, payload: ProfilePayload): Promise<Profile> => {
  const user = await requireUser();
  const input = profileInput.parse(payload);
  const names = splitDisplayName(user.name);

  return writeWithClaims(user.uid, async (uow, claims) => {
    // One account has one role: serialize concurrent sign-ups of the same user.
    await uow.tx.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${user.uid}, 0))`);
    const existing = await findProfiles(user.uid, uow.tx);
    if (existing[role]) throw conflict("already_registered");
    const registered = existing.teacher ? "teacher" : existing.student ? "student" : claims.role;
    if (isRole(registered) && registered !== role) throw conflict("other_role");

    const row = await uow.insert(tables[role], {
      firebaseUid: user.uid,
      firstName: names.firstName.slice(0, 100) || null,
      lastName: names.lastName.slice(0, 150) || null,
      ...input,
    });
    return { result: toProfile(row), claims: { ...claims, role } };
  });
});

export const updateMyProfile = service(async (role: Role, payload: ProfilePayload): Promise<void> => {
  const user = await requireUser();
  const input = profileInput.parse(payload);
  const current = (await findProfiles(user.uid))[role];
  if (!current) throw notFound("Profile");
  await write(user.uid, (uow) => uow.update(tables[role], current, input));
});

/** Deletes the profile and everything that depends on it. The Firebase login itself is kept. */
export const unregister = service(async (): Promise<void> => {
  const user = await requireUser();
  const { teacher, student } = await findProfiles(user.uid);
  if (!teacher && !student) throw notFound("Profile");

  const orphans = await writeWithClaims(user.uid, async (uow, claims) => ({
    result: teacher ? await purgeTeacher(uow, teacher.id) : await purgeStudent(uow, student!.id),
    claims: Object.fromEntries(Object.entries(claims).filter(([key]) => key !== "role")),
  }));
  await deleteObjects(orphans);
});

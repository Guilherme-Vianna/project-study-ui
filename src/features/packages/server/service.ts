import "server-only";
import { and, countDistinct, desc, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { listAttemptsIn } from "@/features/attempts/server/service";
import { recordAttempt, toEntries, type AttemptContext } from "@/features/attempts/server/recording";
import type { AttemptPayload } from "@/features/attempts/model";
import type { Attempt, StudentExerciseEntry } from "@/features/attempts/types";
import { exerciseParts, loadExercises, toExerciseSummary } from "@/features/exercises/server/aggregate";
import { requireStudent, requireTeacher } from "@/server/auth/current-user";
import { db } from "@/server/db/client";
import {
  enrollments,
  exerciseAttempts,
  exercisePackageItems,
  exercisePackageReleases,
  exercisePackages,
  exercises,
} from "@/server/db/schema";
import { write, type UnitOfWork } from "@/server/db/unit-of-work";
import { conflict, notFound, unprocessable } from "@/server/errors";
import * as input from "@/server/input";
import { service } from "@/server/service";
import { PACKAGE_LIMITS, type PackagePayload } from "../model";
import type { ExercisePackage, StudentPackage, StudentPackageSummary } from "../types";

const packageInput = z.object({
  title: input.requiredText(PACKAGE_LIMITS.title),
  description: input.optionalText(PACKAGE_LIMITS.description),
  exerciseIds: input.distinct(input.id, { max: PACKAGE_LIMITS.exercises }),
});

const releaseInput = input.distinct(input.id, { min: 1, max: 200 });

function loadPackages(where: ReturnType<typeof and>) {
  return db().query.exercisePackages.findMany({
    where,
    with: {
      items: { orderBy: exercisePackageItems.position, with: { exercise: { with: exerciseParts } } },
      releases: { orderBy: exercisePackageReleases.id, with: { student: true } },
    },
    orderBy: desc(exercisePackages.id),
  });
}

type PackageAggregate = Awaited<ReturnType<typeof loadPackages>>[number];

function toPackage(item: PackageAggregate): ExercisePackage {
  return {
    id: item.id,
    title: item.title,
    description: item.description,
    exercises: item.items.map(({ exercise }) => toExerciseSummary(exercise)),
    releases: item.releases
      .filter(({ revokedAt }) => !revokedAt)
      .map(({ student, releasedAt }) => ({
        studentId: student.id,
        firstName: student.firstName,
        lastName: student.lastName,
        releasedAt: releasedAt.toISOString(),
      })),
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

async function findOwned(teacherId: string, packageId: string) {
  const [item] = await loadPackages(and(eq(exercisePackages.id, input.id.parse(packageId)), eq(exercisePackages.teacherId, teacherId)));
  if (!item) throw notFound("Package");
  return item;
}

async function parsePackage(teacherId: string, payload: PackagePayload) {
  const data = packageInput.parse(payload);
  const owned = data.exerciseIds.length
    ? await db().$count(exercises, and(eq(exercises.teacherId, teacherId), inArray(exercises.id, data.exerciseIds)))
    : 0;
  if (owned < data.exerciseIds.length) throw unprocessable("unknown_exercises");
  return data;
}

async function syncItems(uow: UnitOfWork, packageId: string, existing: PackageAggregate["items"], exerciseIds: string[]) {
  const byExercise = new Map(existing.map((item) => [item.exerciseId, item]));
  await uow.deleteIds(exercisePackageItems, existing.filter(({ exerciseId }) => !exerciseIds.includes(exerciseId)).map(({ id }) => id));
  const added = [];
  for (const [position, exerciseId] of exerciseIds.entries()) {
    const current = byExercise.get(exerciseId);
    if (current) await uow.update(exercisePackageItems, current, { position });
    else added.push({ packageId, exerciseId, position });
  }
  await uow.insertMany(exercisePackageItems, added);
}

export const listPackages = service(async (): Promise<ExercisePackage[]> => {
  const teacher = await requireTeacher();
  return (await loadPackages(eq(exercisePackages.teacherId, teacher.id))).map(toPackage);
});

export const getPackage = service(async (packageId: string): Promise<ExercisePackage> => {
  const teacher = await requireTeacher();
  return toPackage(await findOwned(teacher.id, packageId));
});

export const createPackage = service(async (payload: PackagePayload): Promise<{ id: string }> => {
  const teacher = await requireTeacher();
  const { title, description, exerciseIds } = await parsePackage(teacher.id, payload);
  return write(teacher.firebaseUid, async (uow) => {
    const { id } = await uow.insert(exercisePackages, { teacherId: teacher.id, title, description });
    await syncItems(uow, id, [], exerciseIds);
    return { id };
  });
});

export const replacePackage = service(async (packageId: string, payload: PackagePayload): Promise<{ id: string }> => {
  const teacher = await requireTeacher();
  const item = await findOwned(teacher.id, packageId);
  const { title, description, exerciseIds } = await parsePackage(teacher.id, payload);
  await write(teacher.firebaseUid, async (uow) => {
    await uow.update(exercisePackages, item, { title, description });
    await syncItems(uow, item.id, item.items, exerciseIds);
  });
  return { id: item.id };
});

export const deletePackage = service(async (packageId: string): Promise<void> => {
  const teacher = await requireTeacher();
  const { id } = await findOwned(teacher.id, packageId);
  if (await db().$count(exerciseAttempts, eq(exerciseAttempts.packageId, id))) throw conflict("in_use");
  await write(teacher.firebaseUid, async (uow) => {
    await uow.delete(exercisePackageItems, eq(exercisePackageItems.packageId, id));
    await uow.delete(exercisePackageReleases, eq(exercisePackageReleases.packageId, id));
    await uow.deleteIds(exercisePackages, [id]);
  });
});

export const releasePackage = service(async (packageId: string, studentIds: string[]): Promise<void> => {
  const teacher = await requireTeacher();
  const ids = releaseInput.parse(studentIds);
  const item = await findOwned(teacher.id, packageId);
  const enrolled = await db().$count(enrollments, and(eq(enrollments.teacherId, teacher.id), inArray(enrollments.studentId, ids)));
  if (enrolled < ids.length) throw notFound("Student");

  const existing = new Map(item.releases.map((release) => [release.studentId, release]));
  await write(teacher.firebaseUid, async (uow) => {
    const releasedAt = new Date();
    for (const studentId of ids) {
      const release = existing.get(studentId);
      if (release?.revokedAt) await uow.update(exercisePackageReleases, release, { revokedAt: null, releasedAt });
    }
    const added = ids.filter((studentId) => !existing.has(studentId));
    await uow.insertMany(exercisePackageReleases, added.map((studentId) => ({ packageId: item.id, studentId, releasedAt })));
  });
});

export const revokePackage = service(async (packageId: string, studentId: string): Promise<void> => {
  const teacher = await requireTeacher();
  const item = await findOwned(teacher.id, packageId);
  const release = item.releases.find((candidate) => candidate.studentId === studentId && !candidate.revokedAt);
  if (!release) throw notFound("Release");
  await write(teacher.firebaseUid, (uow) => uow.update(exercisePackageReleases, release, { revokedAt: new Date() }));
});

/** Visible to a student only while released and while still enrolled with the package's teacher. */
function findReleased(studentId: string, packageId?: string) {
  return db()
    .select({ item: exercisePackages, releasedAt: exercisePackageReleases.releasedAt })
    .from(exercisePackageReleases)
    .innerJoin(exercisePackages, eq(exercisePackages.id, exercisePackageReleases.packageId))
    .innerJoin(
      enrollments,
      and(eq(enrollments.teacherId, exercisePackages.teacherId), eq(enrollments.studentId, exercisePackageReleases.studentId)),
    )
    .where(
      and(
        eq(exercisePackageReleases.studentId, studentId),
        isNull(exercisePackageReleases.revokedAt),
        packageId ? eq(exercisePackages.id, input.id.parse(packageId)) : undefined,
      ),
    )
    .orderBy(desc(exercisePackageReleases.releasedAt));
}

async function requireReleased(packageId: string) {
  const student = await requireStudent();
  const [released] = await findReleased(student.id, packageId);
  if (!released) throw notFound("Package");
  const context: AttemptContext = { studentId: student.id, actor: student.firebaseUid, packageId: released.item.id };
  return { ...released, context };
}

async function loadItems(packageId: string, exerciseId?: string) {
  const items = await db()
    .select()
    .from(exercisePackageItems)
    .where(
      and(
        eq(exercisePackageItems.packageId, packageId),
        exerciseId ? eq(exercisePackageItems.exerciseId, input.id.parse(exerciseId)) : undefined,
      ),
    );
  if (items.length === 0) return [];
  const position = new Map(items.map((item) => [item.exerciseId, item.position]));
  const loaded = await loadExercises(inArray(exercises.id, [...position.keys()]));
  return loaded.sort((a, b) => position.get(a.id)! - position.get(b.id)!);
}

async function requirePackageExercise(packageId: string, exerciseId: string) {
  const { context, item } = await requireReleased(packageId);
  const [exercise] = await loadItems(item.id, exerciseId);
  if (!exercise) throw notFound("Exercise");
  return { context, exercise };
}

export const listMyPackages = service(async (): Promise<StudentPackageSummary[]> => {
  const student = await requireStudent();
  const released = await findReleased(student.id);
  if (released.length === 0) return [];
  const counts = await db()
    .select({
      packageId: exercisePackageItems.packageId,
      exercises: countDistinct(exercisePackageItems.exerciseId),
      attempted: countDistinct(exerciseAttempts.exerciseId),
    })
    .from(exercisePackageItems)
    .leftJoin(
      exerciseAttempts,
      and(
        eq(exerciseAttempts.packageId, exercisePackageItems.packageId),
        eq(exerciseAttempts.exerciseId, exercisePackageItems.exerciseId),
        eq(exerciseAttempts.studentId, student.id),
      ),
    )
    .where(inArray(exercisePackageItems.packageId, released.map(({ item }) => item.id)))
    .groupBy(exercisePackageItems.packageId);
  const byPackage = new Map(counts.map((row) => [row.packageId, row]));
  return released.map(({ item, releasedAt }) => ({
    id: item.id,
    teacherId: item.teacherId,
    title: item.title,
    description: item.description,
    releasedAt: releasedAt.toISOString(),
    exerciseCount: byPackage.get(item.id)?.exercises ?? 0,
    attemptedExercises: byPackage.get(item.id)?.attempted ?? 0,
  }));
});

export const getMyPackage = service(async (packageId: string): Promise<StudentPackage> => {
  const { item, releasedAt, context } = await requireReleased(packageId);
  return {
    id: item.id,
    teacherId: item.teacherId,
    title: item.title,
    description: item.description,
    releasedAt: releasedAt.toISOString(),
    exercises: await toEntries(context, await loadItems(item.id)),
  };
});

export const getPackageExercise = service(async (packageId: string, exerciseId: string): Promise<StudentExerciseEntry> => {
  const { context, exercise } = await requirePackageExercise(packageId, exerciseId);
  const [entry] = await toEntries(context, [exercise]);
  return entry;
});

export const submitPackageAttempt = service(async (packageId: string, exerciseId: string, payload: AttemptPayload): Promise<Attempt> => {
  const { context, exercise } = await requirePackageExercise(packageId, exerciseId);
  return recordAttempt(context, exercise, payload);
});

export const listPackageAttempts = service(async (packageId: string, exerciseId: string): Promise<Attempt[]> => {
  const { context } = await requireReleased(packageId);
  return listAttemptsIn(context, exerciseId);
});

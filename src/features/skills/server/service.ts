import "server-only";
import { and, eq, inArray, or, sql } from "drizzle-orm";
import { z } from "zod";
import { requireEnrollment } from "@/features/enrollments/server/service";
import { requireStudent, requireTeacher } from "@/server/auth/current-user";
import { db } from "@/server/db/client";
import { exerciseSkills, skillGroups, skillLevels, skills, studentSkills, studentSkillsHistory } from "@/server/db/schema";
import { isUniqueViolation, write, type UnitOfWork } from "@/server/db/unit-of-work";
import { conflict, notFound, unprocessable } from "@/server/errors";
import * as input from "@/server/input";
import { service } from "@/server/service";
import { SKILL_LIMITS, type SkillGroupPayload } from "../model";
import type { SkillGroup, StudentSkill, StudentSkillHistoryEntry } from "../types";

type GroupItem = typeof skills.$inferSelect;

const description = z
  .string()
  .trim()
  .max(SKILL_LIMITS.description)
  .nullish()
  .transform((value) => value ?? null);

const item = z.object({ id: input.id.optional(), name: input.requiredText(SKILL_LIMITS.name), description });
type ItemInput = z.output<typeof item>;

const itemList = (min: number, max: number) =>
  z
    .array(item)
    .min(min)
    .max(max)
    .refine((items) => new Set(items.map(({ name }) => name.toLowerCase())).size === items.length, "Names must be unique")
    .refine((items) => {
      const ids = items.flatMap(({ id }) => id ?? []);
      return new Set(ids).size === ids.length;
    }, "Ids must be unique");

const groupInput = z.object({
  name: input.requiredText(SKILL_LIMITS.name),
  description,
  levels: itemList(SKILL_LIMITS.levels.min, SKILL_LIMITS.levels.max),
  skills: itemList(0, SKILL_LIMITS.skills),
});

const assessmentInput = z.object({ levelId: input.id, notes: input.optionalText(SKILL_LIMITS.notes) });

const withItems = {
  levels: { orderBy: skillLevels.position },
  skills: { orderBy: skills.position },
} as const;

function loadGroups(where: ReturnType<typeof and>) {
  return db().query.skillGroups.findMany({ where, with: withItems, orderBy: sql`lower(${skillGroups.name})` });
}

const toItem = ({ id, name, description, position }: GroupItem) => ({ id, name, description, position });

function toGroup(group: Awaited<ReturnType<typeof loadGroups>>[number]): SkillGroup {
  return {
    id: group.id,
    name: group.name,
    description: group.description,
    levels: group.levels.map(toItem),
    skills: group.skills.map(toItem),
    createdAt: group.createdAt.toISOString(),
    updatedAt: group.updatedAt.toISOString(),
  };
}

async function findOwnedGroup(teacherId: string, groupId: string) {
  const [group] = await loadGroups(and(eq(skillGroups.id, input.id.parse(groupId)), eq(skillGroups.teacherId, teacherId)));
  if (!group) throw notFound("Skill group");
  return group;
}

async function findOwnedSkill(teacherId: string, skillId: string) {
  const [row] = await db()
    .select({ skill: skills })
    .from(skills)
    .innerJoin(skillGroups, eq(skillGroups.id, skills.groupId))
    .where(and(eq(skills.id, input.id.parse(skillId)), eq(skillGroups.teacherId, teacherId)));
  if (!row) throw notFound("Skill");
  return row.skill;
}

export async function missingSkills(teacherId: string, ids: string[]) {
  if (ids.length === 0) return false;
  const found = await db()
    .select({ id: skills.id })
    .from(skills)
    .innerJoin(skillGroups, eq(skillGroups.id, skills.groupId))
    .where(and(eq(skillGroups.teacherId, teacherId), inArray(skills.id, ids)));
  return found.length < ids.length;
}

async function ensureNameAvailable(teacherId: string, name: string) {
  const [taken] = await db()
    .select({ id: skillGroups.id })
    .from(skillGroups)
    .where(and(eq(skillGroups.teacherId, teacherId), eq(sql`lower(${skillGroups.name})`, sql`lower(${name})`)))
    .limit(1);
  if (taken) throw conflict("name_taken");
}

async function ensureUnused(skillIds: string[], levelIds: string[]) {
  const assessed = await db().$count(
    studentSkills,
    or(inArray(studentSkills.skillId, skillIds), inArray(studentSkills.levelId, levelIds)),
  );
  if (assessed) throw conflict("used_by_students");
  if (await db().$count(exerciseSkills, inArray(exerciseSkills.skillId, skillIds))) throw conflict("used_by_exercises");
}

function removedIds(existing: GroupItem[], wanted: ItemInput[]) {
  const keep = new Set(wanted.map(({ id }) => id));
  return existing.filter(({ id }) => !keep.has(id)).map(({ id }) => id);
}

function rejectUnknownIds(existing: GroupItem[], wanted: ItemInput[]) {
  const known = new Set(existing.map(({ id }) => id));
  if (wanted.some(({ id }) => id && !known.has(id))) throw unprocessable("invalid_input", "Unknown level or skill");
}

async function syncItems(
  uow: UnitOfWork,
  table: typeof skills | typeof skillLevels,
  groupId: string,
  existing: GroupItem[],
  wanted: ItemInput[],
) {
  await uow.deleteIds(table, removedIds(existing, wanted));
  const byId = new Map(existing.map((current) => [current.id, current]));
  const added = [];
  for (const [position, { id, name, description }] of wanted.entries()) {
    const current = id ? byId.get(id) : undefined;
    if (current) await uow.update(table, current, { name, description, position });
    else added.push({ groupId, name, description, position });
  }
  await uow.insertMany(table, added);
}

const nameConflict = (error: unknown) => (isUniqueViolation(error) ? conflict("name_taken") : error);

export const listSkillGroups = service(async (): Promise<SkillGroup[]> => {
  const teacher = await requireTeacher();
  return (await loadGroups(eq(skillGroups.teacherId, teacher.id))).map(toGroup);
});

export const getSkillGroup = service(async (groupId: string): Promise<SkillGroup> => {
  const teacher = await requireTeacher();
  return toGroup(await findOwnedGroup(teacher.id, groupId));
});

export const createSkillGroup = service(async (payload: SkillGroupPayload): Promise<{ id: string }> => {
  const teacher = await requireTeacher();
  const data = groupInput.parse(payload);
  rejectUnknownIds([], [...data.levels, ...data.skills]);
  await ensureNameAvailable(teacher.id, data.name);
  try {
    return await write(teacher.firebaseUid, async (uow) => {
      const { id } = await uow.insert(skillGroups, { teacherId: teacher.id, name: data.name, description: data.description });
      await syncItems(uow, skillLevels, id, [], data.levels);
      await syncItems(uow, skills, id, [], data.skills);
      return { id };
    });
  } catch (error) {
    throw nameConflict(error);
  }
});

export const replaceSkillGroup = service(async (groupId: string, payload: SkillGroupPayload): Promise<void> => {
  const teacher = await requireTeacher();
  const data = groupInput.parse(payload);
  const group = await findOwnedGroup(teacher.id, groupId);
  rejectUnknownIds(group.levels, data.levels);
  rejectUnknownIds(group.skills, data.skills);
  await ensureUnused(removedIds(group.skills, data.skills), removedIds(group.levels, data.levels));
  if (data.name.toLowerCase() !== group.name.toLowerCase()) await ensureNameAvailable(teacher.id, data.name);
  try {
    await write(teacher.firebaseUid, async (uow) => {
      await uow.update(skillGroups, group, { name: data.name, description: data.description });
      await syncItems(uow, skillLevels, group.id, group.levels, data.levels);
      await syncItems(uow, skills, group.id, group.skills, data.skills);
    });
  } catch (error) {
    throw nameConflict(error);
  }
});

export const deleteSkillGroup = service(async (groupId: string): Promise<void> => {
  const teacher = await requireTeacher();
  const group = await findOwnedGroup(teacher.id, groupId);
  const skillIds = group.skills.map(({ id }) => id);
  const levelIds = group.levels.map(({ id }) => id);
  await ensureUnused(skillIds, levelIds);
  await write(teacher.firebaseUid, async (uow) => {
    await uow.deleteIds(skills, skillIds);
    await uow.deleteIds(skillLevels, levelIds);
    await uow.deleteIds(skillGroups, [group.id]);
  });
});

async function listAssessments(studentId: string, teacherId?: string): Promise<StudentSkill[]> {
  const rows = await db().query.studentSkills.findMany({
    where: eq(studentSkills.studentId, studentId),
    with: { skill: { with: { group: true } }, level: true },
  });
  return rows
    .filter(({ skill }) => !teacherId || skill.group.teacherId === teacherId)
    .sort((a, b) => a.skill.group.name.localeCompare(b.skill.group.name, "pt-BR") || a.skill.position - b.skill.position)
    .map((row) => ({
      id: row.id,
      studentId: row.studentId,
      skill: { id: row.skill.id, name: row.skill.name, group: { id: row.skill.group.id, name: row.skill.group.name } },
      level: toItem(row.level),
      notes: row.notes,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }));
}

async function findAssessment(studentId: string, skillId: string) {
  const [assessment] = await db()
    .select()
    .from(studentSkills)
    .where(and(eq(studentSkills.studentId, studentId), eq(studentSkills.skillId, skillId)));
  return assessment;
}

export const listStudentSkills = service(async (studentId: string): Promise<StudentSkill[]> => {
  const teacher = await requireTeacher();
  await requireEnrollment(teacher.id, studentId);
  return listAssessments(studentId, teacher.id);
});

export const listMySkills = service(async (): Promise<StudentSkill[]> => {
  const student = await requireStudent();
  return listAssessments(student.id);
});

export const assessStudentSkill = service(
  async (studentId: string, skillId: string, levelId: string, notes: string | null): Promise<void> => {
    const teacher = await requireTeacher();
    const data = assessmentInput.parse({ levelId, notes });
    await requireEnrollment(teacher.id, studentId);
    const skill = await findOwnedSkill(teacher.id, skillId);
    const [level] = await db()
      .select()
      .from(skillLevels)
      .where(and(eq(skillLevels.id, data.levelId), eq(skillLevels.groupId, skill.groupId)));
    if (!level) throw unprocessable("invalid_input", "Level does not belong to this skill group");

    const current = await findAssessment(studentId, skill.id);
    try {
      await write(teacher.firebaseUid, async (uow) => {
        if (current) await uow.update(studentSkills, current, data);
        else await uow.insert(studentSkills, { studentId, skillId: skill.id, ...data });
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw conflict("in_use", "Skill was assessed concurrently");
      throw error;
    }
  },
);

export const removeStudentSkill = service(async (studentId: string, skillId: string): Promise<void> => {
  const teacher = await requireTeacher();
  await requireEnrollment(teacher.id, studentId);
  const skill = await findOwnedSkill(teacher.id, skillId);
  const current = await findAssessment(studentId, skill.id);
  if (!current) throw notFound("Assessment");
  await write(teacher.firebaseUid, (uow) => uow.deleteIds(studentSkills, [current.id]));
});

export const getStudentSkillHistory = service(async (studentId: string, skillId: string): Promise<StudentSkillHistoryEntry[]> => {
  const teacher = await requireTeacher();
  await requireEnrollment(teacher.id, studentId);
  const skill = await findOwnedSkill(teacher.id, skillId);
  const rows = await db()
    .select({
      operation: studentSkillsHistory.operation,
      levelId: studentSkillsHistory.levelId,
      levelName: skillLevels.name,
      levelPosition: skillLevels.position,
      notes: studentSkillsHistory.notes,
      validFrom: studentSkillsHistory.validFrom,
      changedBy: studentSkillsHistory.changedBy,
    })
    .from(studentSkillsHistory)
    .leftJoin(skillLevels, eq(skillLevels.id, studentSkillsHistory.levelId))
    .where(and(eq(studentSkillsHistory.studentId, studentId), eq(studentSkillsHistory.skillId, skill.id)))
    .orderBy(studentSkillsHistory.validFrom, studentSkillsHistory.historyId);
  return rows.map((row) => ({ ...row, validFrom: row.validFrom.toISOString() }));
});

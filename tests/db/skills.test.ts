import { describe, expect, it } from "vitest";
import {
  assessStudentSkill,
  createSkillGroup,
  deleteSkillGroup,
  getSkillGroup,
  getStudentSkillHistory,
  listMySkills,
  listStudentSkills,
  removeStudentSkill,
  replaceSkillGroup,
} from "@/features/skills/server/service";
import { as, classroom, failsWith, newExercise, register, type Person } from "./world";

const item = (name: string, id?: string) => ({ name, description: null, ...(id ? { id } : {}) });
const payload = { name: "Inglês", description: null, levels: [item("A1"), item("B1"), item("C1")], skills: [item("Grammar"), item("Speaking")] };

async function newGroup(teacher: Person) {
  const { id } = await as(teacher, () => createSkillGroup(payload));
  const group = await as(teacher, () => getSkillGroup(id));
  const idOf = (name: string) => [...group.levels, ...group.skills].find((entry) => entry.name === name)!.id;
  return { id, idOf };
}

describe("skills", () => {
  it("validates names and keeps groups unique per teacher", async () => {
    const [teacher, other] = await Promise.all([register("teacher"), register("teacher")]);
    const { id } = await newGroup(teacher);
    await failsWith(as(teacher, () => createSkillGroup({ ...payload, name: "inglês" })), 409, "name_taken");
    await failsWith(as(teacher, () => createSkillGroup({ ...payload, name: "x", levels: [] })), 422);
    await failsWith(as(teacher, () => createSkillGroup({ ...payload, name: "x", skills: [item("a"), item("A")] })), 422);
    await failsWith(as(other, () => getSkillGroup(id)), 404);
  });

  it("reorders, renames, adds and removes items keeping ids", async () => {
    const teacher = await register("teacher");
    const { id, idOf } = await newGroup(teacher);
    const levels = [item("Fluente", idOf("C1")), item("A1", idOf("A1")), item("Nativo")];
    await as(teacher, () => replaceSkillGroup(id, { ...payload, levels, skills: [item("Speaking", idOf("Speaking"))] }));

    const group = await as(teacher, () => getSkillGroup(id));
    expect(group.levels.map(({ name, position }) => [name, position])).toEqual([["Fluente", 0], ["A1", 1], ["Nativo", 2]]);
    expect(group.levels[0].id).toBe(idOf("C1"));
    expect(group.skills.map((skill) => skill.id)).toEqual([idOf("Speaking")]);
    const unknown = [item("X", "00000000-0000-7000-8000-000000000000")];
    await failsWith(as(teacher, () => replaceSkillGroup(id, { ...payload, levels: unknown })), 422);
  });

  it("tracks a student's evolution and protects assessed items", async () => {
    const { teacher, student } = await classroom();
    const { id, idOf } = await newGroup(teacher);
    const speaking = idOf("Speaking");
    await as(teacher, () => assessStudentSkill(student.id, speaking, idOf("A1"), null));
    await as(teacher, () => assessStudentSkill(student.id, speaking, idOf("B1"), "Melhorou"));

    expect(await as(student, listMySkills)).toMatchObject([{ notes: "Melhorou", level: { name: "B1" }, skill: { name: "Speaking", group: { name: "Inglês" } } }]);
    const history = await as(teacher, () => getStudentSkillHistory(student.id, speaking));
    expect(history.map(({ operation, levelName }) => [operation, levelName])).toEqual([["insert", "A1"], ["update", "B1"]]);

    await failsWith(as(teacher, () => deleteSkillGroup(id)), 409, "used_by_students");
    await as(teacher, () => removeStudentSkill(student.id, speaking));
    await newExercise(teacher, { skillIds: [speaking] });
    await failsWith(as(teacher, () => deleteSkillGroup(id)), 409, "used_by_exercises");
  });

  it("restricts assessments to the teacher's own students, skills and levels", async () => {
    const { teacher, student } = await classroom();
    const [other, stranger] = await Promise.all([register("teacher"), register("student")]);
    const [mine, foreign] = [await newGroup(teacher), await newGroup(other)];
    const assess = (by: Person, studentId: string, levelId: string) => as(by, () => assessStudentSkill(studentId, mine.idOf("Grammar"), levelId, null));
    await failsWith(assess(teacher, student.id, foreign.idOf("A1")), 422);
    await failsWith(assess(teacher, stranger.id, mine.idOf("A1")), 404);
    await failsWith(assess(other, student.id, mine.idOf("A1")), 404);
    await failsWith(assess(student, student.id, mine.idOf("A1")), 403);
    await failsWith(as(other, () => listStudentSkills(student.id)), 404);
  });
});

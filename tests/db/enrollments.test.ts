import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import {
  acceptInvite,
  createInvite,
  leaveTeacher,
  listMyInvites,
  listMyStudents,
  listMyTeachers,
  previewInvite,
  removeStudent,
  revokeInvite,
} from "@/features/enrollments/server/service";
import { db } from "@/server/db/client";
import { enrollmentsHistory, teacherInvites } from "@/server/db/schema";
import { as, classroom, enroll, failsWith, operations, register } from "./world";

const tomorrow = () => new Date(Date.now() + 86_400_000).toISOString();

describe("invites and enrollments", () => {
  it("lets a student preview and accept an invite once", async () => {
    const [teacher, student] = await Promise.all([register("teacher"), register("student", "Grace")]);
    const { token } = await as(teacher, () => createInvite(tomorrow()));

    expect((await as(student, () => previewInvite(token))).teacher).toEqual({ id: teacher.id, firstName: "Ada", lastName: "Lovelace" });
    await as(student, () => acceptInvite(token));
    await failsWith(as(student, () => acceptInvite(token)), 409, "already_enrolled");

    expect((await as(teacher, listMyStudents)).map(({ firstName }) => firstName)).toEqual(["Grace"]);
    expect((await as(student, listMyTeachers)).map(({ id }) => id)).toEqual([teacher.id]);
  });

  it("restricts who creates and accepts invites", async () => {
    const { teacher, student } = await classroom();
    const { token } = await as(teacher, () => createInvite(null));
    await failsWith(as(student, () => createInvite(null)), 403);
    await failsWith(as(teacher, () => acceptInvite(token)), 403);
    await failsWith(as(student, () => acceptInvite("unknown")), 404);
    await failsWith(as(teacher, () => createInvite("2020-01-01T00:00:00Z")), 422);
  });

  it("turns off revoked and expired invites", async () => {
    const [teacher, other, student] = await Promise.all([register("teacher"), register("teacher"), register("student")]);
    const revoked = await as(teacher, () => createInvite(null));
    const expired = await as(teacher, () => createInvite(tomorrow()));
    await db().update(teacherInvites).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(teacherInvites.id, expired.id));

    await failsWith(as(other, () => revokeInvite(revoked.id)), 404);
    await as(teacher, () => revokeInvite(revoked.id));

    await failsWith(as(student, () => acceptInvite(revoked.token)), 410, "gone");
    await failsWith(as(student, () => previewInvite(expired.token)), 410, "gone");
    expect((await as(teacher, listMyInvites)).map(({ isActive }) => isActive)).toEqual([false, false]);
  });

  it("ends an enrollment from either side and allows coming back", async () => {
    const { teacher, student } = await classroom();
    await as(student, () => leaveTeacher(teacher.id));
    await enroll(teacher, student);
    await as(teacher, () => removeStudent(student.id));
    await failsWith(as(teacher, () => removeStudent(student.id)), 404);
    expect(await operations(enrollmentsHistory, student)).toEqual(["insert", "delete", "insert"]);
  });
});

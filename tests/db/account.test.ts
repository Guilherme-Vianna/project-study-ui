import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { getMyAccount, registerProfile, unregister, updateMyProfile } from "@/features/account/server/service";
import { createInvite, listMyStudents, listMyTeachers } from "@/features/enrollments/server/service";
import { uploadImage } from "@/features/images/server/service";
import { db } from "@/server/db/client";
import { exercisesHistory, studentsHistory, teachers, teachersHistory } from "@/server/db/schema";
import { as, classroom, failsWith, identity, newExercise, newSubject, newUser, operations, storage } from "./world";

describe("account", () => {
  it("requires a session", async () => {
    await failsWith(getMyAccount(), 401, "unauthorized");
  });

  it("registers a teacher with normalized data, the role claim and history", async () => {
    const user = newUser();
    identity.claims.set(user.uid, { tenant: "school-a" });
    const profile = await as(user, () =>
      registerProfile("teacher", {
        firstName: " Ada ",
        lastName: "Lovelace",
        birthDate: "1985-12-10",
        postalCode: "01310-100",
        mobilePhone: "(11) 98765-4321",
      }),
    );

    expect(profile).toMatchObject({ firstName: "Ada", postalCode: "01310100", mobilePhone: "+5511987654321", profileComplete: true });
    expect(identity.claims.get(user.uid)).toEqual({ tenant: "school-a", role: "teacher" });
    expect(await as(user, getMyAccount)).toMatchObject({ role: "teacher", teacher: { id: profile.id }, student: null });
    expect(await operations(teachersHistory, user)).toEqual(["insert"]);
  });

  it("prefills the name from Firebase and reports what is missing", async () => {
    const profile = await as(newUser("Maria da Silva"), () => registerProfile("student", {}));
    expect(profile).toMatchObject({ firstName: "Maria", lastName: "da Silva", missingFields: ["birthDate", "postalCode", "mobilePhone"] });
  });

  it.each([{ birthDate: "2999-01-01" }, { postalCode: "1234567" }, { mobilePhone: "(11) 3456-7890" }])(
    "rejects invalid profile data %o",
    async (payload) => {
      await failsWith(as(newUser(), () => registerProfile("teacher", payload)), 422, "invalid_input");
    },
  );

  it("allows one role per account, even for simultaneous sign-ups", async () => {
    const user = newUser();
    const results = await as(user, () =>
      Promise.allSettled([registerProfile("teacher", {}), registerProfile("student", {})]),
    );
    expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    const { role } = await as(user, getMyAccount);
    await failsWith(as(user, () => registerProfile(role!, {})), 409, "already_registered");
    await failsWith(as(user, () => registerProfile(role === "teacher" ? "student" : "teacher", {})), 409, "other_role");
  });

  it("rolls the registration back when Firebase refuses the claim", async () => {
    const user = newUser();
    identity.failNextWrite = true;
    await failsWith(as(user, () => registerProfile("teacher", {})), 503);
    expect(await db().$count(teachers, eq(teachers.firebaseUid, user.uid))).toBe(0);
  });

  it("closes the previous history version on update", async () => {
    const user = newUser();
    await as(user, () => registerProfile("student", { firstName: "Ada" }));
    await as(user, () => updateMyProfile("student", { postalCode: "20040-020" }));
    await as(user, () => updateMyProfile("student", { postalCode: "20040020" }));

    const rows = await db().select().from(studentsHistory).where(eq(studentsHistory.firebaseUid, user.uid)).orderBy(studentsHistory.historyId);
    expect(rows.map(({ operation, postalCode }) => [operation, postalCode])).toEqual([["insert", null], ["update", "20040020"]]);
    expect(rows[0].validTo).toEqual(rows[1].validFrom);
    expect(rows[1].validTo).toBeNull();
  });

  it("purges everything a teacher owns when they leave", async () => {
    const { teacher, student } = await classroom();
    const image = await as(teacher, () => uploadImage(Buffer.from("GIF89a-image"), "a.gif"));
    await newExercise(teacher, {
      subjectIds: [await newSubject(teacher, "Álgebra")],
      images: [{ imageId: image.id, placement: "statement" }],
    });
    await as(teacher, () => createInvite(null));

    await as(teacher, unregister);

    expect(storage.objects.has(image.objectName)).toBe(false);
    expect(identity.claims.get(teacher.uid)).toEqual({});
    expect((await as(teacher, getMyAccount)).role).toBeNull();
    expect(await as(student, listMyTeachers)).toEqual([]);
    expect(await operations(exercisesHistory, teacher)).toEqual(["insert", "delete"]);
  });

  it("removes a student who leaves from the teacher's list", async () => {
    const { teacher, student } = await classroom();
    await as(student, unregister);
    expect(await as(teacher, listMyStudents)).toEqual([]);
  });
});

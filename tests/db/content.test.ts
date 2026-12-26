import { describe, expect, it } from "vitest";
import { createExercise, deleteExercise, getExercise, listMyExercises, replaceExercise } from "@/features/exercises/server/service";
import { deleteImage, detectImageType, uploadImage } from "@/features/images/server/service";
import { createSubject, deleteSubject, listMySubjects, updateSubject } from "@/features/subjects/server/service";
import { exerciseImagesHistory, exerciseOptionsHistory, exerciseSubjectsHistory } from "@/server/db/schema";
import { as, choice, exercisePayload, failsWith, newExercise, newSubject, open, operations, register, storage } from "./world";

const PNG = Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), Buffer.alloc(16)]);
const option = (text: string | null, isCorrect = false, imageId: string | null = null) => ({ text, isCorrect, imageId });

describe("subjects", () => {
  it("keeps names unique per teacher ignoring case and lists them in order", async () => {
    const [teacher, other] = await Promise.all([register("teacher"), register("teacher")]);
    const algebra = await newSubject(teacher, "  álgebra ");
    await newSubject(teacher, "Geometria");
    await newSubject(other, "Álgebra");

    await failsWith(as(teacher, () => createSubject({ name: "GEOMETRIA", description: null })), 409, "name_taken");
    await failsWith(as(teacher, () => updateSubject(algebra, { name: "geometria", description: null })), 409, "name_taken");
    await as(teacher, () => updateSubject(algebra, { name: "Aritmética", description: "Contas" }));
    expect((await as(teacher, listMySubjects)).map(({ name }) => name)).toEqual(["Aritmética", "Geometria"]);
  });

  it("belongs to one teacher and never to students", async () => {
    const [teacher, other, student] = await Promise.all([register("teacher"), register("teacher"), register("student")]);
    const subject = await newSubject(teacher, "Física");
    await failsWith(as(other, () => deleteSubject(subject)), 404);
    await failsWith(as(student, listMySubjects), 403);
  });

  it("untags exercises when deleted", async () => {
    const teacher = await register("teacher");
    const subject = await newSubject(teacher, "Química");
    const { id } = await newExercise(teacher, { subjectIds: [subject] });
    await as(teacher, () => deleteSubject(subject));
    expect((await as(teacher, () => getExercise(id))).subjects).toEqual([]);
    expect(await operations(exerciseSubjectsHistory, teacher)).toEqual(["insert", "delete"]);
  });
});

describe("images", () => {
  it("detects the type from the bytes", () => {
    expect(detectImageType(PNG)).toBe("image/png");
    expect(detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(detectImageType(Buffer.from("RIFF\0\0\0\0WEBPVP8 "))).toBe("image/webp");
    expect(detectImageType(Buffer.from("<script>alert(1)</script>"))).toBeNull();
  });

  it("stores the object, refuses invalid files and deletes only unused images", async () => {
    const [teacher, student] = await Promise.all([register("teacher"), register("student")]);
    await failsWith(as(teacher, () => uploadImage(Buffer.from("text"), "evil.png")), 415);
    await failsWith(as(teacher, () => uploadImage(Buffer.alloc(0), "a.png")), 422);
    await failsWith(as(student, () => uploadImage(PNG, "a.png")), 403);

    const image = await as(teacher, () => uploadImage(PNG, " figura.png "));
    expect(image).toMatchObject({ objectName: `teachers/${teacher.id}/images/${image.id}.png`, originalFilename: "figura.png" });
    const exercise = await newExercise(teacher, { questions: [choice({ options: [option("a", true), option(null, false, image.id)] })] });
    await failsWith(as(teacher, () => deleteImage(image.id)), 409, "in_use");
    await as(teacher, () => deleteExercise(exercise.id));
    await as(teacher, () => deleteImage(image.id));
    expect(storage.objects.has(image.objectName)).toBe(false);
  });
});

describe("exercises", () => {
  it.each([
    ["a single option", choice({ options: [option("só uma", true)] })],
    ["no correct option", choice({ options: [option("a"), option("b")] })],
    ["an empty option", choice({ options: [option("a", true), option(null)] })],
    ["options in an open question", { ...open(), options: [option("a"), option("b")] }],
  ])("rejects %s", async (_, question) => {
    const teacher = await register("teacher");
    await failsWith(as(teacher, () => createExercise(exercisePayload({ questions: [question] }))), 422, "invalid_input");
  });

  it("accepts only references owned by the teacher", async () => {
    const [teacher, other] = await Promise.all([register("teacher"), register("teacher")]);
    const subject = await newSubject(other, "Biologia");
    const image = await as(other, () => uploadImage(PNG, "a.png"));
    await failsWith(as(teacher, () => createExercise(exercisePayload({ subjectIds: [subject] }))), 422, "unknown_subjects");
    const questions = [choice({ options: [option("a", true), option(null, false, image.id)] })];
    await failsWith(as(teacher, () => createExercise(exercisePayload({ questions }))), 422, "unknown_images");
  });

  it("edits questions, options and links in place, keeping ids", async () => {
    const teacher = await register("teacher");
    const [algebra, geometry] = [await newSubject(teacher, "Álgebra"), await newSubject(teacher, "Geometria")];
    const [first, second] = [await as(teacher, () => uploadImage(PNG, "1.png")), await as(teacher, () => uploadImage(PNG, "2.png"))];
    const created = await newExercise(teacher, {
      subjectIds: [algebra],
      images: [first, second].map(({ id }) => ({ imageId: id, placement: "attachment" })),
      questions: [choice({ options: [option("3"), option("4", true), option("5")] }), open("mudança")],
    });

    const updated = await as(teacher, () =>
      replaceExercise(
        created.id,
        exercisePayload({
          title: "Quanto é 2 + 3?",
          subjectIds: [geometry],
          images: [{ imageId: second.id, placement: "statement" }],
          questions: [choice({ options: [option("3"), option("5", true)] })],
        }),
      ),
    );

    expect(updated.title).toBe("Quanto é 2 + 3?");
    expect(updated.questions.map(({ id }) => id)).toEqual([created.questions[0].id]);
    expect(updated.questions[0].options.map(({ id, text }) => [id, text])).toEqual([
      [created.questions[0].options[0].id, "3"],
      [created.questions[0].options[1].id, "5"],
    ]);
    expect(updated.subjects.map(({ name }) => name)).toEqual(["Geometria"]);
    expect(updated.images.map(({ image, placement, position }) => [image.id, placement, position])).toEqual([[second.id, "statement", 0]]);
    expect((await operations(exerciseOptionsHistory, teacher)).sort()).toEqual(["delete", "insert", "insert", "insert", "update"]);
    expect((await operations(exerciseImagesHistory, teacher)).sort()).toEqual(["delete", "insert", "insert", "update"]);
  });

  it("is visible only to its owner", async () => {
    const [teacher, other, student] = await Promise.all([register("teacher"), register("teacher"), register("student")]);
    const { id } = await newExercise(teacher);
    await failsWith(as(other, () => getExercise(id)), 404);
    await failsWith(as(other, () => deleteExercise(id)), 404);
    await failsWith(as(student, () => createExercise(exercisePayload())), 403);
    expect(await as(other, listMyExercises)).toEqual([]);
  });
});

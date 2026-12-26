import { describe, expect, it } from "vitest";
import {
  emptyDraft,
  emptyQuestion,
  
  
  
  parseHours,
  
  toExercisePayload,
  type DraftQuestion,
  type ExerciseDraft,
} from "./model";
import { validateExercise } from "./validation";

function choiceQuestion(): DraftQuestion {
  const question = emptyQuestion("multiple_choice");
  question.options = question.options.slice(0, 2).map((option, index) => ({ ...option, text: index ? "1" : "1/2", isCorrect: index === 0 }));
  return question;
}

function multipleChoice(overrides: Partial<ExerciseDraft> = {}): ExerciseDraft {
  return { ...emptyDraft(), title: "Seno de 30°", questions: [choiceQuestion()], ...overrides };
}

describe("hours", () => {
  it("parses decimal hours with comma or dot", () => {
    expect(parseHours("1,5")).toBe(1.5);
    expect(parseHours("0.25")).toBe(0.25);
    expect(parseHours("")).toBeNull();
    expect(parseHours("1h")).toBeUndefined();
  });
});

describe("toExercisePayload", () => {
  it("builds the exercise with every question", () => {
    const open = { ...emptyQuestion("open_answer"), statement: " Explique ", expectedAnswer: " 1/2 " };
    const payload = toExercisePayload(
      multipleChoice({
        statement: "  ",
        estimatedHours: "0,5",
        subjectIds: ["s1", "s1", "s2"],
        skillIds: ["k1", "k1"],
        images: [{ imageId: "i1", url: null, name: null, placement: "statement" }],
        questions: [{ ...choiceQuestion(), expectedAnswer: "ignored" }, open],
      }),
    );
    expect(payload).toEqual({
      title: "Seno de 30°",
      statement: null,
      estimatedHours: 0.5,
      subjectIds: ["s1", "s2"],
      skillIds: ["k1"],
      images: [{ imageId: "i1", placement: "statement" }],
      questions: [
        {
          type: "multiple_choice",
          statement: null,
          expectedAnswer: null,
          options: [
            { text: "1/2", isCorrect: true, imageId: null },
            { text: "1", isCorrect: false, imageId: null },
          ],
        },
        { type: "open_answer", statement: "Explique", expectedAnswer: "1/2", options: [] },
      ],
    });
  });
});

describe("validateExercise", () => {

  it("requires a title, a correct option and content in every option", () => {
    const question = choiceQuestion();
    question.options = question.options.map((option) => ({ ...option, isCorrect: false }));
    question.options[1] = { ...question.options[1], text: "" };
    const errors = validateExercise(multipleChoice({ title: "", questions: [question] }));
    expect(errors.title).toMatch(/título/);
    expect(errors.questionErrors?.[question.key].options).toMatch(/correta/);
    expect(errors.questionErrors?.[question.key].optionText?.[question.options[1].key]).toMatch(/Escreva a alternativa/);
  });

  it("checks the estimated time", () => {
    expect(validateExercise(multipleChoice({ estimatedHours: "abc" })).estimatedHours).toMatch(/números/);
    expect(validateExercise(multipleChoice({ estimatedHours: "200" })).estimatedHours).toMatch(/168/);
  });
});

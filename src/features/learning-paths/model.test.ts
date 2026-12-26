import { describe, expect, it } from "vitest";
import { emptyLearningPathDraft, emptyLink, emptyStep, toLearningPathPayload, validateLearningPath, type LearningPathDraft } from "./model";

const link = (url: string) => ({ ...emptyLink(), url });

describe("learning path draft", () => {
  it("validates each kind of step and normalizes what is saved", () => {
    expect(validateLearningPath(emptyLearningPathDraft())).toMatchObject({
      title: expect.any(String),
      subject: expect.any(String),
      steps: "Adicione pelo menos uma etapa.",
    });

    const [theory, practice, exam] = [emptyStep("theory"), emptyStep("exercises"), emptyStep("mock_exam")];
    const draft: LearningPathDraft = { title: " Trilha ", description: " ", subjectId: "s1", steps: [theory, practice, exam] };
    expect(validateLearningPath(draft).stepErrors).toEqual({
      [theory.key]: { title: expect.any(String), content: "Escreva um texto ou adicione pelo menos um link." },
      [practice.key]: { title: expect.any(String), exercises: "Escolha pelo menos um exercício." },
      [exam.key]: { mockExam: "Escolha um simulado." },
    });

    for (const url of ["javascript:alert(1)", "data:text/html,x", "ftp://site.com", "https://user:pw@site.com", "aula"]) {
      const bad = link(url);
      const found = validateLearningPath({ ...draft, steps: [{ ...theory, title: "x", links: [bad] }] });
      expect(found.stepErrors?.[theory.key].links, url).toHaveProperty(bad.key);
    }

    const filled = [
      { ...theory, title: " Seno ", links: [link("youtube.com/watch?v=1"), emptyLink()] },
      { ...practice, title: "Pratique", exerciseIds: ["e1", "e1", "e2"] },
      { ...exam, mockExamId: "m1", title: "ignored" },
    ];
    expect(validateLearningPath({ ...draft, steps: filled })).toEqual({});
    expect(toLearningPathPayload({ ...draft, steps: filled })).toEqual({
      title: "Trilha",
      description: null,
      subjectId: "s1",
      steps: [
        { id: null, kind: "theory", title: "Seno", content: null, links: [{ title: null, url: "https://youtube.com/watch?v=1" }] },
        { id: null, kind: "exercises", title: "Pratique", exerciseIds: ["e1", "e2"] },
        { id: null, kind: "mock_exam", mockExamId: "m1" },
      ],
    });
  });
});

import { emptyStep, type LearningPathDraft } from "./model";
import type { LearningPath } from "./types";

export function draftFromLearningPath(path: LearningPath): LearningPathDraft {
  return {
    title: path.title,
    description: path.description ?? "",
    subjectId: path.subject.id,
    steps: path.steps.map((step) => {
      const draft = { ...emptyStep(step.kind), id: step.id };
      if (step.kind === "mock_exam") return { ...draft, mockExamId: step.mockExam.id };
      if (step.kind === "exercises") return { ...draft, title: step.title, exerciseIds: step.exercises.map(({ id }) => id) };
      const links = step.links.map(({ id, title, url }) => ({ key: id, title: title ?? "", url }));
      return { ...draft, title: step.title, content: step.content ?? "", links };
    }),
  };
}

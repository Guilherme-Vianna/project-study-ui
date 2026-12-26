import type { Exercise } from "@/features/exercises/types";
import { newOptionKey, newQuestionKey, questionTypes, type ExerciseDraft, type ExerciseListOption } from "./model";

export function draftFromExercise(exercise: Exercise): ExerciseDraft {
  const questions = [...exercise.questions].sort((a, b) => a.position - b.position);
  const images = [...exercise.images].sort((a, b) => a.position - b.position);
  return {
    title: exercise.title,
    statement: exercise.statement ?? "",
    estimatedHours: exercise.estimatedHours === null ? "" : String(exercise.estimatedHours).replace(".", ","),
    subjectIds: exercise.subjects.map((subject) => subject.id),
    skillIds: exercise.skills.map((skill) => skill.id),
    images: images.map((link) => ({
      imageId: link.image.id,
      url: link.image.url,
      name: link.image.originalFilename,
      placement: link.placement,
    })),
    questions: questions.map((question) => ({
      key: newQuestionKey(),
      type: question.type,
      statement: question.statement ?? "",
      expectedAnswer: question.expectedAnswer ?? "",
      options: [...question.options]
        .sort((a, b) => a.position - b.position)
        .map((option) => ({
          key: newOptionKey(),
          text: option.text ?? "",
          isCorrect: option.isCorrect,
          image: option.image
            ? { imageId: option.image.id, url: option.image.url, name: option.image.originalFilename }
            : null,
        })),
    })),
  };
}

export function toExerciseListOptions(exercises: Exercise[]): ExerciseListOption[] {
  return exercises
    .map((exercise) => ({
      id: exercise.id,
      title: exercise.title,
      types: questionTypes(exercise.questions),
      questionCount: exercise.questions.length,
      subjects: exercise.subjects,
    }))
    .sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
}

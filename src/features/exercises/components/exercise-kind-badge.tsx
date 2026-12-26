import { exerciseKindLabel, questionCountLabel, type ExerciseType } from "@/features/exercises/model";

export function ExerciseKindBadge({ types, questionCount }: { types: ExerciseType[]; questionCount: number }) {
  return (
    <span className="text-sm text-muted">
      {exerciseKindLabel(types)}
      {questionCount > 1 && ` · ${questionCountLabel(questionCount)}`}
    </span>
  );
}

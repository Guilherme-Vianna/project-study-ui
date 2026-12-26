import Link from "next/link";
import { formatHours, questionCountLabel } from "@/features/exercises/model";
import type { ExerciseSummary } from "@/features/exercises/types";
import { EXERCISES_PATH } from "@/lib/routes";

export function ExerciseSummaryList({ exercises }: { exercises: ExerciseSummary[] }) {
  return (
    <ol className="flex flex-col divide-y divide-border">
      {exercises.map((exercise, index) => (
        <li key={exercise.id} className="flex items-start gap-3 py-3">
          <span aria-hidden="true" className="w-6 shrink-0 text-right text-muted tabular-nums">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <Link href={`${EXERCISES_PATH}/${exercise.id}`} className="font-medium text-ink hover:text-primary hover:underline">
              {exercise.title}
            </Link>
            <p className="text-sm text-muted">
              {questionCountLabel(exercise.questionCount)}
              {exercise.estimatedHours ? ` · ${formatHours(exercise.estimatedHours)}` : ""}
              {exercise.subjects.length > 0 && ` · ${exercise.subjects.map((subject) => subject.name).join(", ")}`}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

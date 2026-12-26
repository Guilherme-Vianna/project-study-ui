import Link from "next/link";
import { ProgressBar } from "@/components/ui/progress-bar";
import type { Progress } from "@/features/plans/types";
import { formatHours } from "@/features/exercises/model";
import { WEEKDAYS } from "@/features/plans/model";

const weekdayShort = new Map(WEEKDAYS.map((day) => [day.value, day.short]));

function HoursBar({ label, completed, target, detail, done }: { label: string; completed: number; target: number; detail?: string; done: boolean }) {
  return (
    <div>
      <div className="mb-1 flex flex-wrap justify-between gap-x-3 text-sm">
        <span className="font-medium text-ink">{label}</span>
        <span className="text-muted">
          {formatHours(completed)} de {formatHours(target)}
          {detail}
        </span>
      </div>
      <ProgressBar label={label} value={completed} max={target} done={done} />
    </div>
  );
}

type PlanProgressProps = {
  progress: Progress;
  pendingHref?: string;
  subjectsOpen?: boolean;
};

export function PlanProgress({ progress, pendingHref, subjectsOpen = false }: PlanProgressProps) {
  const subjects = (
    <ul className="flex flex-col gap-3">
      {progress.subjects.map((subject) => {
        const days = subject.weekdays.length ? subject.weekdays.map((day) => weekdayShort.get(day)).join(", ") : "qualquer dia";
        const done = subject.weekRemainingHours <= 0;
        return (
          <li key={subject.subject.id}>
            <HoursBar
              label={subject.subject.name}
              completed={subject.weekCompletedHours}
              target={subject.weeklyHours}
              done={done}
              detail={`${done ? " · meta cumprida" : ` · faltam ${formatHours(subject.weekRemainingHours)}`} · ${days}`}
            />
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="flex flex-col gap-4">
      <HoursBar
        label="Esta semana"
        completed={progress.weekCompletedHours}
        target={progress.requiredWeeklyHours}
        done={progress.requiredWeeklyHours > 0 && progress.weekCompletedHours >= progress.requiredWeeklyHours}
      />
      <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
        <Fact label="Exercícios feitos" value={`${progress.attemptedExercises} de ${progress.availableExercises}`} />
        <Fact label="Respostas enviadas" value={String(progress.totalAttempts)} />
        <Fact label="Aguardando correção" value={String(progress.pendingReviews)} href={progress.pendingReviews > 0 ? pendingHref : undefined} />
        <Fact label="Aprovadas" value={String(progress.approvedAttempts)} />
        <Fact label="Total estudado" value={formatHours(progress.completedHours)} />
      </dl>
      {progress.subjects.length > 0 &&
        (subjectsOpen ? (
          subjects
        ) : (
          <details>
            <summary className="cursor-pointer py-1 text-sm font-medium text-primary focus-visible:outline-2 focus-visible:outline-primary">
              Por assunto nesta semana
            </summary>
            <div className="mt-2">{subjects}</div>
          </details>
        ))}
    </div>
  );
}

function Fact({ label, value, href }: { label: string; value: string; href?: string }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold text-ink">
        {href ? (
          <Link href={href} className="text-primary underline underline-offset-4">
            {value} · corrigir
          </Link>
        ) : (
          value
        )}
      </dd>
    </div>
  );
}

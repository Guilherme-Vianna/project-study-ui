import Link from "next/link";
import type { Progress } from "@/features/plans/types";
import { formatHours } from "@/features/exercises/model";
import { WEEKDAYS } from "@/features/plans/model";

const weekdayShort = new Map(WEEKDAYS.map((day) => [day.value, day.short]));

export function ProgressBar({ label, value, detail, tone }: { label: string; value: number; detail: string; tone: "primary" | "success" }) {
  return (
    <div>
      <div className="flex justify-between gap-3 text-xs">
        <span className="font-medium text-ink">{label}</span>
        <span className="text-right text-muted">{detail}</span>
      </div>
      <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} className="mt-1.5 h-2 rounded-full bg-canvas">
        <div className={`h-2 rounded-full ${tone === "success" ? "bg-success" : "bg-primary"}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export function weekRate(progress: Pick<Progress, "weekCompletedHours" | "requiredWeeklyHours">) {
  if (!progress.requiredWeeklyHours) return 0;
  return Math.min(100, Math.round((progress.weekCompletedHours / progress.requiredWeeklyHours) * 100));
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
        const rate = subject.weeklyHours ? Math.min(100, Math.round((subject.weekCompletedHours / subject.weeklyHours) * 100)) : 0;
        const days = subject.weekdays.length ? subject.weekdays.map((day) => weekdayShort.get(day)).join(", ") : "qualquer dia";
        return (
          <li key={subject.subject.id}>
            <ProgressBar
              label={subject.subject.name}
              value={rate}
              tone={subject.weekRemainingHours > 0 ? "primary" : "success"}
              detail={`${formatHours(subject.weekCompletedHours)} de ${formatHours(subject.weeklyHours)}${
                subject.weekRemainingHours > 0 ? ` · faltam ${formatHours(subject.weekRemainingHours)}` : " ✓"
              } · ${days}`}
            />
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="flex flex-col gap-4">
      <ProgressBar
        label="Esta semana"
        value={weekRate(progress)}
        detail={`${formatHours(progress.weekCompletedHours)} de ${formatHours(progress.requiredWeeklyHours)}`}
        tone={weekRate(progress) >= 100 ? "success" : "primary"}
      />
      <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        <MiniStat label="Exercícios feitos" value={`${progress.attemptedExercises} de ${progress.availableExercises}`} />
        <MiniStat label="Respostas enviadas" value={String(progress.totalAttempts)} />
        <MiniStat
          label="Aguardando correção"
          value={String(progress.pendingReviews)}
          href={progress.pendingReviews > 0 ? pendingHref : undefined}
          highlight={progress.pendingReviews > 0}
        />
        <MiniStat label="Aprovadas" value={String(progress.approvedAttempts)} />
      </dl>
      <p className="text-xs text-muted">Total estudado no plano: {formatHours(progress.completedHours)}</p>
      {progress.subjects.length > 0 &&
        (subjectsOpen ? (
          subjects
        ) : (
          <details className="rounded-xl bg-canvas px-3 py-2">
            <summary className="cursor-pointer text-sm font-medium text-ink">Por assunto nesta semana</summary>
            <div className="mt-3">{subjects}</div>
          </details>
        ))}
    </div>
  );
}

function MiniStat({ label, value, href, highlight = false }: { label: string; value: string; href?: string; highlight?: boolean }) {
  const content = (
    <>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`font-semibold ${highlight ? "text-accent-strong" : "text-ink"}`}>{value}</dd>
    </>
  );
  return href ? (
    <Link
      href={href}
      className="rounded-xl border border-accent/40 bg-accent-soft px-3 py-2 hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {content}
    </Link>
  ) : (
    <div className="rounded-xl border border-border px-3 py-2">{content}</div>
  );
}

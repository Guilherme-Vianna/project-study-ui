import { Panel } from "@/components/ui/panel";
import { ButtonLink } from "@/components/ui/button-link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { PlanProgress } from "@/features/plans/components/plan-progress";
import { NoPlan } from "@/features/attempts/components/no-plan";
import { AppError } from "@/server/errors";
import { personName } from "@/lib/people";
import { getMyProgress, getMyStudyPlan } from "@/features/plans/server/service";
import { MY_PLAN_PATH, PRACTICE_PATH } from "@/lib/routes";
import { requireStudentAccount } from "@/features/account/server/guards";
import { formatHours } from "@/features/exercises/model";
import { formatDate, isoDate, shiftDate, weekLabel } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Meu plano",
};

export default function MyPlanPage({ searchParams }: PageProps<"/meu-plano">) {
  return (
    <Suspense fallback={<PageLoading label="Carregando seu plano…" />}>
      <MyPlan searchParams={searchParams} />
    </Suspense>
  );
}

async function MyPlan({ searchParams }: Pick<PageProps<"/meu-plano">, "searchParams">) {
  const [account, params] = await Promise.all([requireStudentAccount(), searchParams]);
  if (!account) return <LoadError retryHref={MY_PLAN_PATH} />;
  const week = typeof params.semana === "string" && /^\d{4}-\d{2}-\d{2}$/.test(params.semana) ? params.semana : undefined;

  let data;
  try {
    data = await Promise.all([getMyStudyPlan(), getMyProgress(week)]);
  } catch (error) {
    if (error instanceof AppError && error.status === 404) {
      return (
        <>
          <PageHeader title="Meu plano" />
          <NoPlan />
        </>
      );
    }
    return <LoadError retryHref={MY_PLAN_PATH} />;
  }
  const [plan, progress] = data;
  const teacher = personName(plan.teacher) || "seu professor";
  const today = isoDate(new Date());
  const previous = shiftDate(progress.weekStart, -7);
  const next = shiftDate(progress.weekStart, 7);
  const isCurrentWeek = progress.weekStart <= today && today <= progress.weekEnd;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Plano de ${teacher}, desde ${formatDate(plan.assignedAt)} · meta de ${formatHours(plan.requiredWeeklyHours)} por semana`}
        title={plan.title}
        description={plan.description ?? undefined}
        actions={
          <ButtonLink href={PRACTICE_PATH}>
            Praticar {plan.availableExercises} {plan.availableExercises === 1 ? "exercício" : "exercícios"}
          </ButtonLink>
        }
      />

      <Panel
        title={`${isCurrentWeek ? "Esta semana" : "Semana"} · ${weekLabel(progress.weekStart, progress.weekEnd)}`}
        action={
          <nav aria-label="Trocar semana" className="flex gap-2">
            <ButtonLink href={`${MY_PLAN_PATH}?semana=${previous}`} variant="secondary">
              Semana anterior
            </ButtonLink>
            {!isCurrentWeek && (
              <ButtonLink href={next > today ? MY_PLAN_PATH : `${MY_PLAN_PATH}?semana=${next}`} variant="secondary">
                Próxima
              </ButtonLink>
            )}
          </nav>
        }
      >
        <PlanProgress progress={progress} subjectsOpen />
      </Panel>

      <p className="max-w-3xl text-sm text-muted">
        Cada resposta que você envia soma o tempo estudado em todos os assuntos do plano ligados ao exercício. Exercícios de resposta aberta
        podem ser feitos quantas vezes você quiser; os de múltipla escolha, uma vez.
      </p>
    </div>
  );
}

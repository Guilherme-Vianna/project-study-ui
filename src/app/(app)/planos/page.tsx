import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkRow, RowIcon } from "@/components/ui/row-list";
import { SearchableRows } from "@/components/ui/searchable-rows";
import { StatusText } from "@/components/ui/status-text";
import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { Alert } from "@/components/ui/alert";
import { CalendarIcon, PlusIcon } from "@/components/ui/icons";
import { listMyExercises } from "@/features/exercises/server/service";
import { listActiveAssignments, listMyPlans } from "@/features/plans/server/service";
import { PLANS_PATH } from "@/lib/routes";
import { formatHours } from "@/features/exercises/model";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { exercisesInPlan } from "@/features/plans/model";

export const metadata: Metadata = {
  title: "Planos de estudo",
};

export default function PlansPage({ searchParams }: PageProps<"/planos">) {
  return (
    <>
      <PageHeader
        title="Planos de estudo"
        description="Metas semanais por assunto. O aluno pratica todos os seus exercícios desses assuntos. Monte uma vez e atribua a quantos alunos quiser."
        actions={
          <ButtonLink href={`${PLANS_PATH}/novo`}>
            <PlusIcon /> Novo plano
          </ButtonLink>
        }
      />
      <Suspense fallback={<PageLoading label="Carregando planos…" />}>
        <PlansContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function PlansContent({ searchParams }: Pick<PageProps<"/planos">, "searchParams">) {
  const [account, params] = await Promise.all([requireTeacherAccount(), searchParams]);
  if (!account) return <LoadError retryHref={PLANS_PATH} />;

  let plans;
  let exercises;
  let assignments;
  try {
    [plans, exercises, assignments] = await Promise.all([listMyPlans(), listMyExercises(), listActiveAssignments()]);
  } catch {
    return <LoadError retryHref={PLANS_PATH} />;
  }

  return (
    <div className="flex flex-col gap-4">
      {params.excluido && <Alert tone="success">Plano excluído.</Alert>}
      {plans.length === 0 ? (
        <EmptyState title="Crie seu primeiro plano de estudo">
          Escolha os assuntos e as horas por semana. Os exercícios desses assuntos entram sozinhos, e você atribui o plano aos seus alunos.
        </EmptyState>
      ) : (
        <SearchableRows
          label="Planos de estudo"
          searchLabel="Buscar plano"
          items={plans.map((plan) => {
            const assigned = assignments.filter((assignment) => assignment.planId === plan.id).length;
            const available = exercisesInPlan(exercises, plan.subjects.map((item) => item.subject.id)).length;
            const subjects = plan.subjects.map((item) => item.subject.name).join(", ");
            return {
              id: plan.id,
              text: `${plan.title} ${subjects}`,
              row: (
                <LinkRow
                  href={`${PLANS_PATH}/${plan.id}`}
                  leading={
                    <RowIcon>
                      <CalendarIcon />
                    </RowIcon>
                  }
                  title={plan.title}
                  description={plan.description}
                  meta={[
                    plan.requiredWeeklyHours ? `${formatHours(plan.requiredWeeklyHours)} por semana` : "Sem meta",
                    subjects,
                    `${available} ${available === 1 ? "exercício" : "exercícios"}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                  trailing={
                    <StatusText tone={assigned ? "info" : "neutral"}>{assigned ? `${assigned} ${assigned === 1 ? "aluno" : "alunos"}` : "Sem alunos"}</StatusText>
                  }
                />
              ),
            };
          })}
        />
      )}
    </div>
  );
}

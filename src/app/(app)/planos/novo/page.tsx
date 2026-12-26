import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { PlanEditor } from "@/features/plans/components/plan-editor";
import { listMyExercises } from "@/features/exercises/server/service";
import { listSkillGroups } from "@/features/skills/server/service";
import { listMySubjects } from "@/features/subjects/server/service";
import { PLANS_PATH } from "@/lib/routes";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { toSkillGroupOptions } from "@/features/skills/mappers";
import { toExerciseOptions, toSubjectOptions } from "@/features/plans/mappers";
import { emptyPlanDraft } from "@/features/plans/model";

export const metadata: Metadata = {
  title: "Novo plano de estudo",
};

export default function NewPlanPage() {
  return (
    <>
      <PageHeader
        back={{ href: PLANS_PATH, label: "Planos" }}
        title="Novo plano de estudo"
        description="Escolha os assuntos com a meta de horas por semana. Os exercícios desses assuntos entram sozinhos. Esqueceu de cadastrar algo? Crie aqui mesmo."
      />
      <Suspense fallback={<PageLoading />}>
        <NewPlanForm />
      </Suspense>
    </>
  );
}

async function NewPlanForm() {
  const account = await requireTeacherAccount();
  if (!account) return <LoadError retryHref={`${PLANS_PATH}/novo`} />;
  let data;
  try {
    data = await Promise.all([listMySubjects(), listMyExercises(), listSkillGroups()]);
  } catch {
    return <LoadError retryHref={`${PLANS_PATH}/novo`} />;
  }
  const [subjects, exercises, groups] = data;
  return (
    <PlanEditor
      planId={null}
      initialDraft={emptyPlanDraft()}
      subjects={toSubjectOptions(subjects)}
      exercises={toExerciseOptions(exercises)}
      skillGroups={toSkillGroupOptions(groups)}
      cancelHref={PLANS_PATH}
    />
  );
}

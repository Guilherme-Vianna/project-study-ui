import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { PlanEditor } from "@/features/plans/components/plan-editor";
import { PlanNotFound } from "@/features/plans/components/plan-not-found";
import { AppError } from "@/server/errors";
import { listMyExercises } from "@/features/exercises/server/service";
import { getPlan, listActiveAssignments } from "@/features/plans/server/service";
import { listSkillGroups } from "@/features/skills/server/service";
import { listMySubjects } from "@/features/subjects/server/service";
import { PLANS_PATH } from "@/lib/routes";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { toSkillGroupOptions } from "@/features/skills/mappers";
import { planToDraft, toExerciseOptions, toSubjectOptions } from "@/features/plans/mappers";

export const metadata: Metadata = {
  title: "Editar plano",
};

export default function EditPlanPage({ params }: PageProps<"/planos/[id]/editar">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <EditPlan params={params} />
    </Suspense>
  );
}

async function EditPlan({ params }: Pick<PageProps<"/planos/[id]/editar">, "params">) {
  const [account, { id }] = await Promise.all([requireTeacherAccount(), params]);
  const detailHref = `${PLANS_PATH}/${encodeURIComponent(id)}`;
  if (!account) return <LoadError retryHref={`${detailHref}/editar`} />;

  let data;
  try {
    data = await Promise.all([getPlan(id), listMySubjects(), listMyExercises(), listActiveAssignments(), listSkillGroups()]);
  } catch (error) {
    if (error instanceof AppError && (error.status === 404 || error.status === 422)) return <PlanNotFound />;
    return <LoadError retryHref={`${detailHref}/editar`} />;
  }
  const [plan, subjects, exercises, assignments, groups] = data;

  return (
    <>
      <PageHeader back={{ href: detailHref, label: plan.title }} title="Editar plano" />
      <PlanEditor
        planId={plan.id}
        initialDraft={planToDraft(plan)}
        subjects={toSubjectOptions(subjects)}
        exercises={toExerciseOptions(exercises)}
        skillGroups={toSkillGroupOptions(groups)}
        cancelHref={detailHref}
        assignedCount={assignments.filter((assignment) => assignment.planId === plan.id).length}
      />
    </>
  );
}

import { Panel } from "@/components/ui/panel";
import { ButtonLink } from "@/components/ui/button-link";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { AssignStudentButton } from "@/features/plans/components/assign-student-button";
import { PlanProgress } from "@/features/plans/components/plan-progress";
import { DeletePlanButton, EndAssignmentButton } from "@/features/plans/components/plan-actions";
import { PlanNotFound } from "@/features/plans/components/plan-not-found";
import { Alert } from "@/components/ui/alert";
import { PencilIcon } from "@/components/ui/icons";
import { AppError } from "@/server/errors";
import { listMyStudents } from "@/features/enrollments/server/service";
import { personName } from "@/lib/people";
import { listMyExercises } from "@/features/exercises/server/service";
import { getAssignmentProgress, getPlan, listActiveAssignments, listMyPlans } from "@/features/plans/server/service";
import { EXERCISES_PATH, PLANS_PATH, STUDENTS_PATH } from "@/lib/routes";
import { reviewsHref } from "@/features/attempts/model";
import { exerciseKindLabel, formatHours, questionCountLabel, questionTypes } from "@/features/exercises/model";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { formatDate } from "@/lib/dates";
import { exercisesInPlan, WEEKDAYS } from "@/features/plans/model";
import { formatMobilePhone } from "@/features/account/fields";

export const metadata: Metadata = {
  title: "Plano de estudo",
};

export default function PlanPage({ params, searchParams }: PageProps<"/planos/[id]">) {
  return (
    <Suspense fallback={<PageLoading label="Carregando plano…" />}>
      <PlanDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const weekdayShort = new Map(WEEKDAYS.map((day) => [day.value, day.short]));

async function PlanDetail({ params, searchParams }: PageProps<"/planos/[id]">) {
  const [account, { id }, query] = await Promise.all([requireTeacherAccount(), params, searchParams]);
  const href = `${PLANS_PATH}/${encodeURIComponent(id)}`;
  if (!account) return <LoadError retryHref={href} />;

  let data;
  try {
    data = await Promise.all([getPlan(id), listActiveAssignments(), listMyStudents(), listMyPlans(), listMyExercises()]);
  } catch (error) {
    if (error instanceof AppError && (error.status === 404 || error.status === 422)) return <PlanNotFound />;
    return <LoadError retryHref={href} />;
  }
  const [plan, allAssignments, students, plans, allExercises] = data;
  const assignments = allAssignments.filter((assignment) => assignment.planId === plan.id);

  const progress = await Promise.all(assignments.map((assignment) => getAssignmentProgress(plan.id, assignment.id).catch(() => null)));
  const planTitle = new Map(plans.map((other) => [other.id, other.title]));
  const busy = new Map(allAssignments.map(({ studentId, planId }) => [studentId, { planId, title: planTitle.get(planId) ?? "" }]));

  const studentName = new Map(students.map((student) => [student.id, personName(student) || "Aluno sem nome"]));
  const exercises = exercisesInPlan(allExercises, plan.subjects.map((item) => item.subject.id)).sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={{ href: PLANS_PATH, label: "Planos" }}
        eyebrow="Plano de estudo"
        title={plan.title}
        description={plan.description ?? undefined}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {assignments.length === 0 && <DeletePlanButton planId={plan.id} title={plan.title} />}
            <ButtonLink href={`${href}/editar`} variant="secondary">
              <PencilIcon />
              Editar plano
            </ButtonLink>
          </div>
        }
      />
      {query.salvo === "criado" && <Alert tone="success">Plano criado! Agora atribua a seus alunos.</Alert>}
      {query.salvo === "editado" && <Alert tone="success">Alterações salvas. Os alunos já veem a versão nova.</Alert>}

      <dl className="flex flex-wrap gap-x-10 gap-y-3">
        <Fact label="Meta semanal" value={plan.requiredWeeklyHours ? formatHours(plan.requiredWeeklyHours) : "Sem meta"} />
        <Fact label="Assuntos" value={String(plan.subjects.length)} />
        <Fact label="Exercícios disponíveis" value={String(exercises.length)} />
        <Fact label="Alunos" value={String(assignments.length)} />
      </dl>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <Panel title="Alunos com este plano">
          <AssignStudentButton
            planId={plan.id}
            planTitle={plan.title}
            students={students.map((student) => {
              const current = busy.get(student.id);
              return {
                id: student.id,
                name: studentName.get(student.id) ?? "Aluno",
                phone: student.mobilePhone ? formatMobilePhone(student.mobilePhone) : null,
                status: !current ? "free" : current.planId === plan.id ? "this-plan" : "other-plan",
                otherPlanTitle: current && current.planId !== plan.id ? current.title : null,
              };
            })}
          />
          {assignments.length === 0 ? (
            <p className="text-sm text-muted">Nenhum aluno segue este plano ainda.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {assignments.map((assignment, index) => {
                const name = studentName.get(assignment.studentId) ?? "Aluno";
                const stats = progress[index];
                return (
                  <li key={assignment.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <Link href={`${STUDENTS_PATH}/${assignment.studentId}`} className="block truncate font-medium text-ink hover:text-primary hover:underline">
                          {name}
                        </Link>
                        <p className="text-xs text-muted">Desde {formatDate(assignment.createdAt)}</p>
                      </div>
                      <EndAssignmentButton planId={plan.id} assignmentId={assignment.id} studentName={name} />
                    </div>
                    {stats ? (
                      <div className="mt-4 flex flex-col gap-3">
                        <PlanProgress progress={stats} pendingHref={reviewsHref({ status: "pending", studentId: assignment.studentId })} />
                        <Link
                          href={reviewsHref({ status: "all", studentId: assignment.studentId })}
                          className="self-start rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-primary"
                        >
                          Ver respostas de {name.split(" ")[0]}
                        </Link>
                      </div>
                    ) : (
                      <p className="mt-3 text-sm text-muted">Não foi possível carregar o progresso agora.</p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <div className="flex flex-col gap-6">
          <Panel title="Assuntos e metas">
            {plan.subjects.length === 0 ? (
              <p className="text-sm text-muted">Nenhum assunto. Edite o plano para definir metas semanais.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {plan.subjects.map((item) => (
                  <li key={item.subject.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{item.subject.name}</p>
                      <p className="text-xs text-muted">
                        {item.weekdays.length ? item.weekdays.map((day) => weekdayShort.get(day)).join(", ") : "Qualquer dia"}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm text-ink">
                      {formatHours(item.weeklyHours)} por semana
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Exercícios disponíveis" description="Todos os seus exercícios com algum assunto do plano. Novos exercícios entram sozinhos.">
            {exercises.length === 0 ? (
              <p className="text-sm text-muted">
                Nenhum exercício usa os assuntos deste plano.{" "}
                <Link href={`${EXERCISES_PATH}/novo`} className="font-medium text-primary underline-offset-4 hover:underline">
                  Criar exercício
                </Link>
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {exercises.map((exercise) => (
                  <li key={exercise.id} className="py-2.5">
                    <Link href={`${EXERCISES_PATH}/${exercise.id}`} className="font-medium text-ink hover:text-primary hover:underline">
                      {exercise.title}
                    </Link>
                    <p className="text-xs text-muted">
                      {exerciseKindLabel(questionTypes(exercise.questions))}
                      {exercise.questions.length > 1 ? ` · ${questionCountLabel(exercise.questions.length)}` : ""}
                      {exercise.estimatedHours ? ` · ${formatHours(exercise.estimatedHours)}` : ""}
                      {exercise.subjects.length > 0 && ` · ${exercise.subjects.map((subject) => subject.name).join(", ")}`}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="font-semibold text-ink">{value}</dd>
    </div>
  );
}

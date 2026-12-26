import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { AssignStudentButton } from "@/features/plans/components/assign-student-button";
import { PlanProgress } from "@/features/plans/components/plan-progress";
import { DeletePlanButton, EndAssignmentButton } from "@/features/plans/components/plan-actions";
import { PlanNotFound } from "@/features/plans/components/plan-not-found";
import { Alert } from "@/components/ui/alert";
import { BooksIcon, ClipboardIcon, PencilIcon, UsersIcon } from "@/components/ui/icons";
import { AppError } from "@/server/errors";
import { listMyStudents } from "@/features/enrollments/server/service";
import { personName, initialsOf } from "@/lib/people";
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
            <Link
              href={`${href}/editar`}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-medium text-white hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <PencilIcon />
              Editar plano
            </Link>
          </div>
        }
      />
      {query.salvo === "criado" && <Alert tone="success">Plano criado! Agora atribua a seus alunos.</Alert>}
      {query.salvo === "editado" && <Alert tone="success">Alterações salvas. Os alunos já veem a versão nova.</Alert>}

      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Meta semanal" value={plan.requiredWeeklyHours ? formatHours(plan.requiredWeeklyHours) : "—"} />
        <Stat label="Assuntos" value={String(plan.subjects.length)} />
        <Stat label="Exercícios disponíveis" value={String(exercises.length)} />
        <Stat label="Alunos" value={String(assignments.length)} />
      </dl>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <Panel title="Alunos com este plano" icon={<UsersIcon className="size-5" />}>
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
            <p className="rounded-2xl bg-canvas px-4 py-3 text-sm text-muted">Nenhum aluno segue este plano ainda.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {assignments.map((assignment, index) => {
                const name = studentName.get(assignment.studentId) ?? "Aluno";
                const stats = progress[index];
                return (
                  <li key={assignment.id} className="rounded-2xl border border-border p-4">
                    <div className="flex items-center gap-3">
                      <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary">
                        {initialsOf(name)}
                      </span>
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
          <Panel title="Assuntos e metas" icon={<BooksIcon className="size-5" />}>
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
                    <span className="shrink-0 rounded-full bg-primary-soft px-2.5 py-1 text-sm font-medium text-primary">
                      {formatHours(item.weeklyHours)}/sem
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Exercícios disponíveis" icon={<ClipboardIcon className="size-5" />}>
            <p className="-mt-2 text-sm text-muted">Todos os seus exercícios com algum assunto do plano. Novos exercícios entram sozinhos.</p>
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

function Panel({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-border bg-surface p-5 sm:p-6">
      <h2 className="flex items-center gap-3 text-lg font-semibold text-ink">
        <span className="flex size-10 items-center justify-center rounded-2xl bg-primary-soft text-primary">{icon}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold text-ink">{value}</dd>
    </div>
  );
}

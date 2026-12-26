import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { CorrectnessBadge, ReviewBadge } from "@/features/attempts/components/attempt-parts";
import { PlanProgress } from "@/features/plans/components/plan-progress";
import { StudentSkillsPanel, type Assessment } from "@/features/skills/components/student-skills-panel";
import { BooksIcon, CalendarIcon, ClipboardIcon } from "@/components/ui/icons";
import { listAttempts } from "@/features/attempts/server/service";
import { AppError } from "@/server/errors";
import { listMyStudents } from "@/features/enrollments/server/service";
import { personName } from "@/lib/people";
import { listMyExercises } from "@/features/exercises/server/service";
import { getAssignmentProgress, listActiveAssignments, listMyPlans } from "@/features/plans/server/service";
import { listSkillGroups, listStudentSkills } from "@/features/skills/server/service";
import { PLANS_PATH, REVIEWS_PATH, STUDENTS_PATH } from "@/lib/routes";
import { reviewsHref } from "@/features/attempts/model";
import { formatHours } from "@/features/exercises/model";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { formatDate, formatDateTime } from "@/lib/dates";
import { formatMobilePhone } from "@/features/account/fields";

export const metadata: Metadata = {
  title: "Aluno",
};

export default function StudentPage({ params }: PageProps<"/alunos/[id]">) {
  return (
    <Suspense fallback={<PageLoading label="Carregando aluno…" />}>
      <StudentDetail params={params} />
    </Suspense>
  );
}

function NotFound() {
  return (
    <div className="max-w-xl rounded-3xl border border-border bg-surface p-8">
      <h1 className="text-xl font-semibold text-ink">Aluno não encontrado</h1>
      <p className="mt-2 text-muted">Ele pode ter saído da sua lista. Volte para ver seus alunos.</p>
      <Link href={STUDENTS_PATH} className="mt-6 inline-flex font-medium text-primary underline-offset-4 hover:underline">
        Ver alunos
      </Link>
    </div>
  );
}

const byPosition = <T extends { position: number }>(items: T[]) => [...items].sort((a, b) => a.position - b.position);

async function StudentDetail({ params }: Pick<PageProps<"/alunos/[id]">, "params">) {
  const [account, { id }] = await Promise.all([requireTeacherAccount(), params]);
  const href = `${STUDENTS_PATH}/${encodeURIComponent(id)}`;
  if (!account) return <LoadError retryHref={href} />;

  let data;
  try {
    data = await Promise.all([listMyStudents(), listSkillGroups(), listMyPlans(), listMyExercises()]);
  } catch {
    return <LoadError retryHref={href} />;
  }
  const [students, groups, plans, exercises] = data;
  const student = students.find((item) => item.id === id);
  if (!student) return <NotFound />;

  let details;
  try {
    const [skills, attempts, assignments] = await Promise.all([
      listStudentSkills(id),
      listAttempts({ studentId: id }, { limit: 8 }),
      listActiveAssignments(),
    ]);
    const assignment = assignments.find((item) => item.studentId === id);
    const plan = plans.find((item) => item.id === assignment?.planId);
    const active = assignment && plan ? { plan, assignment } : null;
    const progress = active ? await getAssignmentProgress(active.plan.id, active.assignment.id).catch(() => null) : null;
    details = { skills, attempts, active, progress };
  } catch (error) {
    if (error instanceof AppError && error.status === 404) return <NotFound />;
    return <LoadError retryHref={href} />;
  }
  const { skills, attempts, active, progress } = details;
  const name = personName(student) || "Aluno sem nome";
  const exerciseTitle = new Map(exercises.map((exercise) => [exercise.id, exercise.title]));
  const assessments: Record<string, Assessment> = Object.fromEntries(
    skills.map((item) => [item.skill.id, { levelId: item.level.id, notes: item.notes ?? "", updatedLabel: formatDate(item.updatedAt) }]),
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={{ href: STUDENTS_PATH, label: "Alunos" }}
        eyebrow="Aluno"
        title={name}
        description={student.mobilePhone ? formatMobilePhone(student.mobilePhone) : undefined}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <Panel title="Habilidades" icon={<BooksIcon className="size-5" />}>
          <p className="-mt-2 text-sm text-muted">Escolha o nível de cada habilidade. Cada mudança fica registrada na evolução do aluno.</p>
          <StudentSkillsPanel
            studentId={id}
            studentName={name}
            assessments={assessments}
            groups={[...groups]
              .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
              .map((group) => ({
                id: group.id,
                name: group.name,
                levels: byPosition(group.levels).map(({ id: levelId, name: levelName }) => ({ id: levelId, name: levelName })),
                skills: byPosition(group.skills).map(({ id: skillId, name: skillName }) => ({ id: skillId, name: skillName })),
              }))}
          />
        </Panel>

        <div className="flex flex-col gap-6">
          <Panel title="Plano de estudo" icon={<CalendarIcon className="size-5" />}>
            {active ? (
              <>
                <div>
                  <Link href={`${PLANS_PATH}/${active.plan.id}`} className="font-medium text-ink hover:text-primary hover:underline">
                    {active.plan.title}
                  </Link>
                  <p className="text-xs text-muted">
                    Desde {formatDate(active.assignment.createdAt)} · meta de {formatHours(active.plan.requiredWeeklyHours)} por semana
                  </p>
                </div>
                {progress ? (
                  <PlanProgress progress={progress} pendingHref={reviewsHref({ studentId: id })} />
                ) : (
                  <p className="text-sm text-muted">Não foi possível carregar o progresso agora.</p>
                )}
              </>
            ) : (
              <p className="text-sm text-muted">
                {name.split(" ")[0]} não está com nenhum plano.{" "}
                <Link href={PLANS_PATH} className="font-medium text-primary underline-offset-4 hover:underline">
                  Atribuir um plano
                </Link>
              </p>
            )}
          </Panel>

          <Panel title="Últimas respostas" icon={<ClipboardIcon className="size-5" />}>
            {attempts.items.length === 0 ? (
              <p className="text-sm text-muted">Nenhuma resposta enviada ainda.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {attempts.items.map((attempt) => (
                  <li key={attempt.id} className="py-2.5">
                    <Link href={`${REVIEWS_PATH}/${attempt.id}`} className="font-medium text-ink hover:text-primary hover:underline">
                      {exerciseTitle.get(attempt.exerciseId) ?? "Exercício excluído"}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span>{formatDateTime(attempt.submittedAt)}</span>
                      <CorrectnessBadge isCorrect={attempt.isCorrect} />
                      <ReviewBadge status={attempt.reviewStatus} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {attempts.total > attempts.items.length && (
              <Link href={reviewsHref({ status: "all", studentId: id })} className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                Ver todas as {attempts.total} respostas
              </Link>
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

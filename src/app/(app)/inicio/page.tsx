import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CreateMenu } from "@/components/app/create-menu";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { Hero } from "@/components/ui/hero";
import { CalendarIcon, ExamIcon, ExerciseIcon, ForwardIcon, PackageIcon, PathIcon } from "@/components/ui/icons";
import { Panel } from "@/components/ui/panel";
import { LinkRow, RowIcon, RowList } from "@/components/ui/row-list";
import { Section } from "@/components/ui/section";
import { StatusText } from "@/components/ui/status-text";
import { CompleteProfileCard } from "@/features/account/components/complete-profile-card";
import { profileOf, isRole, ROLE_COPY } from "@/features/account/roles";
import { loadCurrentAccount } from "@/features/account/server/current-account";
import { CorrectnessBadge } from "@/features/attempts/components/attempt-parts";
import { listAttempts, listPlanExercises } from "@/features/attempts/server/service";
import { listMyStudents, listMyTeachers } from "@/features/enrollments/server/service";
import { exerciseKindLabel, formatHours, questionTypes } from "@/features/exercises/model";
import { listMyExercises } from "@/features/exercises/server/service";
import { listMyPackages } from "@/features/packages/server/service";
import { PlanProgress } from "@/features/plans/components/plan-progress";
import { getMyProgress, getMyStudyPlan, listActiveAssignments, listMyPlans } from "@/features/plans/server/service";
import { formatDateTime, greeting } from "@/lib/dates";
import { personName } from "@/lib/people";
import {
  EXERCISES_PATH,
  HOME_PATH,
  LEARNING_PATHS_PATH,
  MOCK_EXAMS_PATH,
  MY_PACKAGES_PATH,
  MY_PLAN_PATH,
  ONBOARDING_PATH,
  PACKAGES_PATH,
  PLANS_PATH,
  PRACTICE_PATH,
  REVIEWS_PATH,
  STUDENTS_PATH,
} from "@/lib/routes";
import { AppError } from "@/server/errors";

export const metadata: Metadata = {
  title: "Início",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function HomePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageLoading label="Carregando sua conta…" />}>
      <Home searchParams={searchParams} />
    </Suspense>
  );
}

async function Home({ searchParams }: { searchParams: SearchParams }) {
  const [{ user, account }, params] = await Promise.all([loadCurrentAccount(), searchParams]);
  if (!account) return <LoadError retryHref={HOME_PATH} />;
  const profile = profileOf(account);
  if (!account.role || !profile) redirect(ONBOARDING_PATH);

  const welcome = params["bem-vindo"];
  const firstName = profile.firstName ?? (account.name ?? user.name ?? "").split(" ")[0];

  await connection();
  const hello = greeting(new Date());

  return (
    <div className="flex flex-col gap-6">
      {isRole(welcome) && <Alert tone="success">Pronto! Seu perfil {ROLE_COPY[welcome].article} foi criado.</Alert>}
      {params.convite === "aceito" && <Alert tone="success">Convite aceito! Seu professor já pode te enviar planos de estudo.</Alert>}
      <PageHeader
        title={firstName ? `${hello}, ${firstName}` : `${hello}!`}
        actions={
          account.role === "teacher" && (
            <CreateMenu
              items={[
                { href: `${EXERCISES_PATH}/novo`, label: "Exercício", icon: <ExerciseIcon /> },
                { href: `${LEARNING_PATHS_PATH}/novo`, label: "Trilha", icon: <PathIcon /> },
                { href: `${MOCK_EXAMS_PATH}/novo`, label: "Simulado", icon: <ExamIcon /> },
                { href: `${PACKAGES_PATH}/novo`, label: "Pacote", icon: <PackageIcon /> },
                { href: `${PLANS_PATH}/novo`, label: "Plano de estudo", icon: <CalendarIcon /> },
              ]}
            />
          )
        }
      />
      <Suspense fallback={<PageLoading />}>{account.role === "teacher" ? <TeacherOverview /> : <StudentOverview />}</Suspense>
      <CompleteProfileCard profile={profile} />
    </div>
  );
}

const PENDING_SHOWN = 6;
const heroButton = "bg-white text-hero-to hover:bg-white/90";

async function TeacherOverview() {
  let data;
  try {
    data = await Promise.all([
      listMyStudents(),
      listMyExercises(),
      listMyPlans(),
      listActiveAssignments(),
      listAttempts({ reviewStatus: "pending" }, { limit: PENDING_SHOWN }),
    ]);
  } catch {
    return <LoadError retryHref={HOME_PATH} />;
  }
  const [students, exercises, plans, assignments, pending] = data;
  const names = new Map(students.map((student) => [student.id, personName(student) || "Aluno sem nome"]));
  const titles = new Map(exercises.map((exercise) => [exercise.id, exercise.title]));
  const planTitles = new Map(plans.map((plan) => [plan.id, plan.title]));
  const planOf = new Map(assignments.map((assignment) => [assignment.studentId, planTitles.get(assignment.planId)]));
  const next = pending.items[0];

  const steps = [
    { done: exercises.length > 0, href: `${EXERCISES_PATH}/novo`, title: "Crie um exercício", meta: "Múltipla escolha ou resposta aberta" },
    { done: plans.length > 0, href: `${PLANS_PATH}/novo`, title: "Monte um plano de estudo", meta: "Assuntos e horas por semana" },
    { done: students.length > 0, href: STUDENTS_PATH, title: "Convide seus alunos", meta: "Envie um link por WhatsApp ou e-mail" },
  ];
  const missing = steps.filter((step) => !step.done);
  const withoutPlan = students.filter((student) => !planOf.has(student.id));
  const studentRows = [...withoutPlan, ...students.filter((student) => planOf.has(student.id))].slice(0, 6);

  return (
    <>
      {next ? (
        <Hero
          eyebrow={pending.total === 1 ? "1 resposta para corrigir" : `${pending.total} respostas para corrigir`}
          title={titles.get(next.exerciseId) ?? "Exercício excluído"}
          leading={<Avatar name={names.get(next.studentId) ?? "Ex-aluno"} className="size-13 text-lg" />}
          action={
            <ButtonLink href={`${REVIEWS_PATH}/${next.id}`} className={heroButton}>
              Corrigir agora
            </ButtonLink>
          }
        >
          {names.get(next.studentId) ?? "Ex-aluno"} · {formatDateTime(next.submittedAt)}
        </Hero>
      ) : (
        missing.length === 0 && <EmptyState title="Tudo corrigido">Quando um aluno responder um exercício, a resposta aparece aqui.</EmptyState>
      )}

      {missing.length > 0 && (
        <Section title="Para começar">
          <RowList label="Para começar">
            {missing.map((step) => (
              <LinkRow key={step.href} href={step.href} title={step.title} meta={step.meta} trailing={<ForwardIcon className="text-muted max-sm:hidden" />} />
            ))}
          </RowList>
        </Section>
      )}

      <div className={`grid grid-cols-1 items-start gap-6 ${pending.items.length > 1 && students.length > 0 ? "lg:grid-cols-2" : ""}`}>
        {pending.items.length > 1 && (
          <Section title="Na fila de correção" link={{ href: REVIEWS_PATH, label: pending.total > PENDING_SHOWN ? `Ver todas (${pending.total})` : "Ver correções" }}>
            <RowList label="Na fila de correção">
              {pending.items.slice(1).map((attempt) => {
                const name = names.get(attempt.studentId) ?? "Ex-aluno";
                return (
                  <LinkRow
                    key={attempt.id}
                    href={`${REVIEWS_PATH}/${attempt.id}`}
                    leading={<Avatar name={name} />}
                    title={titles.get(attempt.exerciseId) ?? "Exercício excluído"}
                    meta={`${name} · ${formatDateTime(attempt.submittedAt)}`}
                    trailing={<CorrectnessBadge isCorrect={attempt.isCorrect} />}
                  />
                );
              })}
            </RowList>
          </Section>
        )}
        {students.length > 0 && (
          <Section title="Seus alunos" link={{ href: STUDENTS_PATH, label: students.length > studentRows.length ? `Ver todos (${students.length})` : "Ver alunos" }}>
            <RowList label="Seus alunos">
              {studentRows.map((student) => {
                const name = names.get(student.id)!;
                return (
                  <LinkRow
                    key={student.id}
                    href={`${STUDENTS_PATH}/${student.id}`}
                    leading={<Avatar name={name} />}
                    title={name}
                    meta={planOf.get(student.id)}
                    trailing={!planOf.has(student.id) && <StatusText tone="warning">Sem plano</StatusText>}
                  />
                );
              })}
            </RowList>
          </Section>
        )}
      </div>
    </>
  );
}

async function loadStudentPlan() {
  try {
    const [plan, progress, entries] = await Promise.all([getMyStudyPlan(), getMyProgress(), listPlanExercises()]);
    return { plan, progress, entries };
  } catch (error) {
    if (error instanceof AppError && error.status === 404) return null;
    throw error;
  }
}

async function StudentOverview() {
  let data;
  try {
    data = await Promise.all([listMyTeachers(), loadStudentPlan(), listMyPackages()]);
  } catch {
    return <LoadError retryHref={HOME_PATH} />;
  }
  const [teachers, current, packages] = data;

  if (teachers.length === 0) {
    return (
      <EmptyState title="Você ainda não tem professor">
        Peça ao seu professor o link de convite e abra no navegador. Depois de confirmar, seus planos de estudo aparecem aqui.
      </EmptyState>
    );
  }

  const todo = current?.entries.filter((entry) => entry.attemptsCount === 0) ?? [];
  const next = todo[0]?.exercise;
  const openPackages = packages.filter((item) => item.attemptedExercises < item.exerciseCount);

  return (
    <>
      {next && (
        <Hero
          eyebrow={todo.length === 1 ? "Falta 1 exercício do seu plano" : `Próximo de ${todo.length} exercícios para fazer`}
          title={next.title}
          action={
            <ButtonLink href={`${PRACTICE_PATH}/${next.id}`} className={heroButton}>
              Fazer agora
            </ButtonLink>
          }
        >
          {[exerciseKindLabel(questionTypes(next.questions)), next.estimatedHours && formatHours(next.estimatedHours), next.subjects.map(({ name }) => name).join(", ")]
            .filter(Boolean)
            .join(" · ")}
        </Hero>
      )}
      {openPackages.length > 0 && (
        <Section title="Pacotes para terminar" link={{ href: MY_PACKAGES_PATH, label: "Ver pacotes" }}>
          <RowList label="Pacotes para terminar">
            {openPackages.map((item) => (
              <LinkRow
                key={item.id}
                href={`${MY_PACKAGES_PATH}/${item.id}`}
                leading={
                  <RowIcon>
                    <PackageIcon />
                  </RowIcon>
                }
                title={item.title}
                description={item.description}
                trailing={
                  <StatusText tone="info">
                    {item.attemptedExercises} de {item.exerciseCount} respondidos
                  </StatusText>
                }
              />
            ))}
          </RowList>
        </Section>
      )}
      {current ? (
        <Panel
          title={current.plan.title}
          description="Seu plano de estudo"
          action={
            <ButtonLink href={MY_PLAN_PATH} variant="secondary">
              Ver plano
            </ButtonLink>
          }
        >
          <PlanProgress progress={current.progress} />
        </Panel>
      ) : (
        <EmptyState title="Seu plano ainda não chegou">Ele aparece aqui assim que seu professor escolher um para você.</EmptyState>
      )}
      <p className="text-sm text-muted">
        {teachers.length === 1 ? "Seu professor: " : "Seus professores: "}
        <span className="font-semibold text-ink">{new Intl.ListFormat("pt-BR").format(teachers.map((teacher) => personName(teacher) || "Professor"))}</span>
      </p>
    </>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { NoPlan } from "@/features/attempts/components/no-plan";
import { PracticeList } from "@/features/attempts/components/practice-list";
import { listPlanExercises } from "@/features/attempts/server/service";
import { AppError } from "@/server/errors";
import { getMyStudyPlan } from "@/features/plans/server/service";
import { MY_PLAN_PATH, PRACTICE_PATH } from "@/lib/routes";
import { requireStudentAccount } from "@/features/account/server/guards";
import { formatHours, questionTypes } from "@/features/exercises/model";
import { formatDate } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Exercícios",
};

export default function PracticePage() {
  return (
    <>
      <PageHeader
        back={{ href: MY_PLAN_PATH, label: "Meu plano" }}
        title="Exercícios"
        description="Todos os exercícios dos assuntos do seu plano. Abra um para responder e ver a correção do professor."
      />
      <Suspense fallback={<PageLoading label="Carregando exercícios…" />}>
        <PracticeContent />
      </Suspense>
    </>
  );
}

async function PracticeContent() {
  const account = await requireStudentAccount();
  if (!account) return <LoadError retryHref={PRACTICE_PATH} />;

  let data;
  try {
    data = await Promise.all([getMyStudyPlan(), listPlanExercises()]);
  } catch (error) {
    if (error instanceof AppError && error.status === 404) return <NoPlan />;
    return <LoadError retryHref={PRACTICE_PATH} />;
  }
  const [plan, entries] = data;

  return (
    <PracticeList
      subjects={plan.subjects.map((item) => item.subject)}
      items={entries.map(({ exercise, attemptsCount, lastAttemptAt, locked }) => ({
        id: exercise.id,
        title: exercise.title,
        types: questionTypes(exercise.questions),
        questionCount: exercise.questions.length,
        subjects: exercise.subjects,
        skills: exercise.skills,
        hoursLabel: exercise.estimatedHours ? formatHours(exercise.estimatedHours) : null,
        attemptsCount,
        lastAttemptLabel: lastAttemptAt ? formatDate(lastAttemptAt) : null,
        locked,
      }))}
    />
  );
}

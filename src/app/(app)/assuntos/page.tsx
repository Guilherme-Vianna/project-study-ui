import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { SubjectBoard } from "@/features/subjects/components/subject-board";
import { listMySubjects } from "@/features/subjects/server/service";
import { HOME_PATH, ONBOARDING_PATH, SUBJECTS_PATH } from "@/lib/routes";
import { loadCurrentAccount } from "@/features/account/server/current-account";
import { formatDate } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Assuntos",
};

export default function SubjectsPage() {
  return (
    <>
      <PageHeader
        title="Assuntos"
        description="Os temas que seus alunos vão estudar, como Trigonometria, Inglês ou Gramática. Você usa os assuntos para organizar exercícios e planos de estudo."
      />
      <Suspense fallback={<PageLoading label="Carregando assuntos…" />}>
        <SubjectsContent />
      </Suspense>
    </>
  );
}

async function SubjectsContent() {
  const { account } = await loadCurrentAccount();
  if (!account) return <LoadError retryHref={SUBJECTS_PATH} />;
  if (!account.role) redirect(ONBOARDING_PATH);
  if (account.role !== "teacher") redirect(HOME_PATH);

  let subjects;
  try {
    subjects = await listMySubjects();
  } catch {
    return <LoadError retryHref={SUBJECTS_PATH} />;
  }

  return (
    <SubjectBoard
      subjects={subjects.map((subject) => ({
        id: subject.id,
        name: subject.name,
        description: subject.description,
        createdAt: subject.createdAt,
        createdLabel: formatDate(subject.createdAt),
      }))}
    />
  );
}

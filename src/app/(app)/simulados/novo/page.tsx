import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { toExerciseListOptions } from "@/features/exercises/mappers";
import { listMyExercises } from "@/features/exercises/server/service";
import { MockExamEditor } from "@/features/mock-exams/components/mock-exam-editor";
import { emptyMockExamDraft } from "@/features/mock-exams/model";
import { MOCK_EXAMS_PATH } from "@/lib/routes";

export const metadata: Metadata = { title: "Novo simulado" };

export default function NewMockExamPage() {
  return (
    <>
      <PageHeader back={{ href: MOCK_EXAMS_PATH, label: "Simulados" }} title="Novo simulado" />
      <Suspense fallback={<PageLoading />}>
        <NewMockExamForm />
      </Suspense>
    </>
  );
}

async function NewMockExamForm() {
  const retry = `${MOCK_EXAMS_PATH}/novo`;
  const account = await requireTeacherAccount();
  if (!account) return <LoadError retryHref={retry} />;
  let exercises;
  try {
    exercises = await listMyExercises();
  } catch {
    return <LoadError retryHref={retry} />;
  }
  return <MockExamEditor mockExamId={null} initialDraft={emptyMockExamDraft()} exercises={toExerciseListOptions(exercises)} />;
}

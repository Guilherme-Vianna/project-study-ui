import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { toExerciseListOptions } from "@/features/exercises/mappers";
import { listMyExercises } from "@/features/exercises/server/service";
import { MockExamEditor } from "@/features/mock-exams/components/mock-exam-editor";
import { MockExamNotFound } from "@/features/mock-exams/components/mock-exam-not-found";
import { draftFromMockExam } from "@/features/mock-exams/mappers";
import { getMockExam } from "@/features/mock-exams/server/service";
import { MOCK_EXAMS_PATH } from "@/lib/routes";
import { AppError } from "@/server/errors";

export const metadata: Metadata = { title: "Editar simulado" };

export default function EditMockExamPage({ params }: PageProps<"/simulados/[id]/editar">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <EditMockExamForm params={params} />
    </Suspense>
  );
}

async function EditMockExamForm({ params }: Pick<PageProps<"/simulados/[id]/editar">, "params">) {
  const [account, { id }] = await Promise.all([requireTeacherAccount(), params]);
  const href = `${MOCK_EXAMS_PATH}/${encodeURIComponent(id)}`;
  if (!account) return <LoadError retryHref={`${href}/editar`} />;
  let data;
  try {
    data = await Promise.all([getMockExam(id), listMyExercises()]);
  } catch (error) {
    if (error instanceof AppError && (error.status === 404 || error.status === 422)) return <MockExamNotFound />;
    return <LoadError retryHref={`${href}/editar`} />;
  }
  const [exam, exercises] = data;
  return (
    <>
      <PageHeader back={{ href, label: exam.title }} title="Editar simulado" />
      <MockExamEditor mockExamId={exam.id} initialDraft={draftFromMockExam(exam)} exercises={toExerciseListOptions(exercises)} />
    </>
  );
}

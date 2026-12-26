import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DeleteContentButton } from "@/components/app/delete-content-button";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button-link";
import { PencilIcon } from "@/components/ui/icons";
import { Panel } from "@/components/ui/panel";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { ExerciseSummaryList } from "@/features/exercises/components/exercise-summary-list";
import { deleteMockExamAction } from "@/features/mock-exams/actions";
import { MockExamNotFound } from "@/features/mock-exams/components/mock-exam-not-found";
import { getMockExam } from "@/features/mock-exams/server/service";
import { exerciseCountLabel } from "@/features/packages/model";
import { LEARNING_PATHS_PATH, MOCK_EXAMS_PATH } from "@/lib/routes";
import { AppError } from "@/server/errors";

export const metadata: Metadata = { title: "Simulado" };

export default function MockExamPage({ params, searchParams }: PageProps<"/simulados/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <MockExamDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function MockExamDetail({ params, searchParams }: PageProps<"/simulados/[id]">) {
  const [account, { id }, query] = await Promise.all([requireTeacherAccount(), params, searchParams]);
  const href = `${MOCK_EXAMS_PATH}/${encodeURIComponent(id)}`;
  if (!account) return <LoadError retryHref={href} />;
  let exam;
  try {
    exam = await getMockExam(id);
  } catch (error) {
    if (error instanceof AppError && (error.status === 404 || error.status === 422)) return <MockExamNotFound />;
    return <LoadError retryHref={href} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={{ href: MOCK_EXAMS_PATH, label: "Simulados" }}
        eyebrow={exerciseCountLabel(exam.exercises.length)}
        title={exam.title}
        description={exam.description ?? undefined}
        actions={
          <ButtonLink href={`${href}/editar`}>
            <PencilIcon /> Editar simulado
          </ButtonLink>
        }
      />
      {query.salvo === "criado" && <Alert tone="success">Simulado criado.</Alert>}
      {query.salvo === "editado" && <Alert tone="success">Alterações salvas.</Alert>}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Panel title="Exercícios">
          {exam.exercises.length ? (
            <ExerciseSummaryList exercises={exam.exercises} />
          ) : (
            <p className="text-sm text-muted">Este simulado ficou sem exercícios. Edite para adicionar.</p>
          )}
        </Panel>
        <div className="flex flex-col items-start gap-4 xl:sticky xl:top-6">
          <Panel title="Sobre o simulado" className="w-full">
            <dl className="flex flex-col gap-3 text-sm">
              <div>
                <dt className="text-muted">Nota mínima</dt>
                <dd className="font-semibold text-ink">{exam.minimumScore === null ? "Sem nota mínima" : `${exam.minimumScore}%`}</dd>
              </div>
              <div>
                <dt className="text-muted">Usado em</dt>
                {exam.paths.length === 0 && <dd className="text-ink">Nenhuma trilha</dd>}
                {exam.paths.map((path) => (
                  <dd key={path.id}>
                    <Link href={`${LEARNING_PATHS_PATH}/${path.id}`} className="font-medium text-primary underline-offset-4 hover:underline">
                      {path.title}
                    </Link>
                  </dd>
                ))}
              </div>
            </dl>
          </Panel>
          <DeleteContentButton
            label="Excluir simulado"
            title="Excluir simulado?"
            description={`“${exam.title}” será excluído. Os exercícios continuam na sua lista.`}
            action={deleteMockExamAction.bind(null, exam.id)}
          />
        </div>
      </div>
    </div>
  );
}

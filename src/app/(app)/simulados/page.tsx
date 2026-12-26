import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { ExamIcon, PlusIcon } from "@/components/ui/icons";
import { LinkRow, RowIcon } from "@/components/ui/row-list";
import { SearchableRows } from "@/components/ui/searchable-rows";
import { StatusText } from "@/components/ui/status-text";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { minimumScoreLabel } from "@/features/mock-exams/model";
import { listMockExams } from "@/features/mock-exams/server/service";
import { exerciseCountLabel } from "@/features/packages/model";
import { MOCK_EXAMS_PATH } from "@/lib/routes";

export const metadata: Metadata = { title: "Simulados" };

export default function MockExamsPage() {
  return (
    <>
      <PageHeader
        title="Simulados"
        description="Junte vários exercícios em um simulado e use nas suas trilhas."
        actions={
          <ButtonLink href={`${MOCK_EXAMS_PATH}/novo`}>
            <PlusIcon /> Novo simulado
          </ButtonLink>
        }
      />
      <Suspense fallback={<PageLoading label="Carregando simulados…" />}>
        <MockExamList />
      </Suspense>
    </>
  );
}

function usage(count: number) {
  if (count === 0) return "Em nenhuma trilha";
  return count === 1 ? "Em 1 trilha" : `Em ${count} trilhas`;
}

async function MockExamList() {
  const account = await requireTeacherAccount();
  if (!account) return <LoadError retryHref={MOCK_EXAMS_PATH} />;
  let exams;
  try {
    exams = await listMockExams();
  } catch {
    return <LoadError retryHref={MOCK_EXAMS_PATH} />;
  }
  if (exams.length === 0) {
    return <EmptyState title="Nenhum simulado ainda">Escolha os exercícios, a ordem e, se quiser, uma nota mínima.</EmptyState>;
  }
  return (
    <SearchableRows
      label="Simulados"
      searchLabel="Buscar simulado"
      items={exams.map((exam) => ({
        id: exam.id,
        text: exam.title,
        row: (
          <LinkRow
            href={`${MOCK_EXAMS_PATH}/${exam.id}`}
            leading={
              <RowIcon>
                <ExamIcon />
              </RowIcon>
            }
            title={exam.title}
            description={exam.description}
            meta={`${exerciseCountLabel(exam.exercises.length)} · ${usage(exam.paths.length)}`}
            trailing={<StatusText tone={exam.minimumScore === null ? "neutral" : "info"}>{minimumScoreLabel(exam.minimumScore)}</StatusText>}
          />
        ),
      }))}
    />
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { PathIcon, PlusIcon } from "@/components/ui/icons";
import { LinkRow, RowIcon } from "@/components/ui/row-list";
import { SearchableRows } from "@/components/ui/searchable-rows";
import { StatusText } from "@/components/ui/status-text";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { ImportPathButton } from "@/features/learning-paths/components/import-path-button";
import { stepCountLabel } from "@/features/learning-paths/model";
import { listLearningPaths } from "@/features/learning-paths/server/service";
import { formatDate } from "@/lib/dates";
import { LEARNING_PATHS_PATH } from "@/lib/routes";

export const metadata: Metadata = { title: "Trilhas" };

export default function LearningPathsPage() {
  return (
    <>
      <PageHeader
        title="Trilhas"
        description="Monte uma sequência de etapas com teoria, exercícios e simulados. Por enquanto, só você vê suas trilhas."
        actions={
          <div className="flex flex-wrap gap-2">
            <ImportPathButton />
            <ButtonLink href={`${LEARNING_PATHS_PATH}/novo`}>
              <PlusIcon /> Nova trilha
            </ButtonLink>
          </div>
        }
      />
      <Suspense fallback={<PageLoading label="Carregando trilhas…" />}>
        <LearningPathList />
      </Suspense>
    </>
  );
}

async function LearningPathList() {
  const account = await requireTeacherAccount();
  if (!account) return <LoadError retryHref={LEARNING_PATHS_PATH} />;
  let paths;
  try {
    paths = await listLearningPaths();
  } catch {
    return <LoadError retryHref={LEARNING_PATHS_PATH} />;
  }
  if (paths.length === 0) {
    return <EmptyState title="Nenhuma trilha ainda">Escolha um assunto e organize as etapas na ordem em que devem ser estudadas.</EmptyState>;
  }
  return (
    <SearchableRows
      label="Trilhas"
      searchLabel="Buscar trilha"
      items={paths.map((path) => ({
        id: path.id,
        text: `${path.title} ${path.subject.name}`,
        row: (
          <LinkRow
            href={`${LEARNING_PATHS_PATH}/${path.id}`}
            leading={
              <RowIcon>
                <PathIcon />
              </RowIcon>
            }
            title={path.title}
            description={path.description}
            meta={`${path.subject.name} · Atualizada em ${formatDate(path.updatedAt)}`}
            trailing={<StatusText tone="neutral">{stepCountLabel(path.steps.length)}</StatusText>}
          />
        ),
      }))}
    />
  );
}

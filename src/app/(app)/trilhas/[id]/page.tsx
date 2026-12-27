import type { Metadata } from "next";
import { Suspense } from "react";
import { DeleteContentButton } from "@/components/app/delete-content-button";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button-link";
import { ExportIcon, PencilIcon } from "@/components/ui/icons";
import { Panel } from "@/components/ui/panel";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { deleteLearningPathAction } from "@/features/learning-paths/actions";
import { LearningPathNotFound } from "@/features/learning-paths/components/learning-path-not-found";
import { PathSteps } from "@/features/learning-paths/components/path-steps";
import { getLearningPath } from "@/features/learning-paths/server/service";
import { LEARNING_PATHS_PATH } from "@/lib/routes";
import { AppError } from "@/server/errors";

export const metadata: Metadata = { title: "Trilha" };

export default function LearningPathPage({ params, searchParams }: PageProps<"/trilhas/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <LearningPathDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function LearningPathDetail({ params, searchParams }: PageProps<"/trilhas/[id]">) {
  const [account, { id }, query] = await Promise.all([requireTeacherAccount(), params, searchParams]);
  const href = `${LEARNING_PATHS_PATH}/${encodeURIComponent(id)}`;
  if (!account) return <LoadError retryHref={href} />;
  let path;
  try {
    path = await getLearningPath(id);
  } catch (error) {
    if (error instanceof AppError && (error.status === 404 || error.status === 422)) return <LearningPathNotFound />;
    return <LoadError retryHref={href} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={{ href: LEARNING_PATHS_PATH, label: "Trilhas" }}
        title={path.title}
        description={path.description ?? undefined}
        actions={
          <div className="flex flex-wrap gap-2">
            <ButtonLink href={`/api/learning-paths/${path.id}/export`} variant="secondary" download>
              <ExportIcon /> Exportar
            </ButtonLink>
            <ButtonLink href={`${href}/editar`}>
              <PencilIcon /> Editar trilha
            </ButtonLink>
          </div>
        }
      />
      {query.salvo === "criado" && <Alert tone="success">Trilha criada.</Alert>}
      {query.salvo === "importado" && <Alert tone="success">Trilha importada.</Alert>}
      {query.salvo === "editado" && <Alert tone="success">Alterações salvas.</Alert>}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Panel title="Etapas">
          <PathSteps steps={path.steps} />
        </Panel>
        <div className="flex flex-col items-start gap-4 xl:sticky xl:top-6">
          <Panel title="Sobre a trilha" className="w-full">
            <dl className="flex flex-col gap-3 text-sm">
              <div>
                <dt className="text-muted">Assunto</dt>
                <dd className="font-semibold text-ink">{path.subject.name}</dd>
              </div>
              <div>
                <dt className="text-muted">Etapas</dt>
                <dd className="font-semibold text-ink">{path.steps.length}</dd>
              </div>
            </dl>
            <p className="text-sm text-muted">Só você vê esta trilha.</p>
          </Panel>
          <DeleteContentButton
            label="Excluir trilha"
            title="Excluir trilha?"
            description={`“${path.title}” será excluída com todas as etapas. Os exercícios e simulados continuam nas suas listas.`}
            action={deleteLearningPathAction.bind(null, path.id)}
          />
        </div>
      </div>
    </div>
  );
}

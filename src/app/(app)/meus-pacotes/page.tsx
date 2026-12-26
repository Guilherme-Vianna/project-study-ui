import { StatusText } from "@/components/ui/status-text";
import { LinkRow, RowIcon, RowList } from "@/components/ui/row-list";
import { ProgressBar } from "@/components/ui/progress-bar";
import { EmptyState } from "@/components/ui/empty-state";
import { PackageIcon } from "@/components/ui/icons";
import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { listMyPackages } from "@/features/packages/server/service";
import { MY_PACKAGES_PATH } from "@/lib/routes";
import { requireStudentAccount } from "@/features/account/server/guards";
import { formatDate } from "@/lib/dates";
import { exerciseCountLabel } from "@/features/packages/model";

export const metadata: Metadata = {
  title: "Pacotes de exercícios",
};

export default function MyPackagesPage() {
  return (
    <>
      <PageHeader
        title="Pacotes de exercícios"
        description="Grupos de exercícios que seu professor liberou para você. Abra um pacote para ver e responder os exercícios."
      />
      <Suspense fallback={<PageLoading label="Carregando pacotes…" />}>
        <MyPackages />
      </Suspense>
    </>
  );
}

async function MyPackages() {
  const account = await requireStudentAccount();
  if (!account) return <LoadError retryHref={MY_PACKAGES_PATH} />;
  let packages;
  try {
    packages = await listMyPackages();
  } catch {
    return <LoadError retryHref={MY_PACKAGES_PATH} />;
  }

  if (packages.length === 0) {
    return (
      <EmptyState title="Nenhum pacote liberado">Quando seu professor liberar um pacote de exercícios para você, ele aparece aqui.</EmptyState>
    );
  }

  return (
    <RowList label="Pacotes de exercícios">
      {packages.map((item) => {
        const done = item.exerciseCount > 0 && item.attemptedExercises >= item.exerciseCount;
        return (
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
            meta={`${exerciseCountLabel(item.exerciseCount)} · Liberado em ${formatDate(item.releasedAt)}`}
            trailing={
              done ? (
                <StatusText tone="success">Concluído</StatusText>
              ) : (
                <div className="w-44">
                  <p className="mb-1 text-muted">
                    {item.attemptedExercises} de {item.exerciseCount} respondidos
                  </p>
                  <ProgressBar label={`Progresso em ${item.title}`} value={item.attemptedExercises} max={item.exerciseCount} />
                </div>
              )
            }
          />
        );
      })}
    </RowList>
  );
}

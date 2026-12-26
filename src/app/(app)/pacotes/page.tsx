import { StatusText } from "@/components/ui/status-text";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkRow, RowIcon } from "@/components/ui/row-list";
import { SearchableRows } from "@/components/ui/searchable-rows";
import { ButtonLink } from "@/components/ui/button-link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { PackageIcon, PlusIcon } from "@/components/ui/icons";
import { listPackages } from "@/features/packages/server/service";
import { PACKAGES_PATH } from "@/lib/routes";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { exerciseCountLabel } from "@/features/packages/model";

export const metadata: Metadata = {
  title: "Pacotes de exercícios",
};

export default function PackagesPage() {
  return (
    <>
      <PageHeader
        title="Pacotes de exercícios"
        description="Agrupe exercícios, como um “Pacote de Nivelamento”, e libere para os alunos quando quiser. Sem liberar, o aluno não vê o pacote."
        actions={
          <ButtonLink
            href={`${PACKAGES_PATH}/novo`}
            
          >
            <PlusIcon /> Novo pacote
          </ButtonLink>
        }
      />
      <Suspense fallback={<PageLoading label="Carregando pacotes…" />}>
        <PackageList />
      </Suspense>
    </>
  );
}

async function PackageList() {
  const account = await requireTeacherAccount();
  if (!account) return <LoadError retryHref={PACKAGES_PATH} />;
  let packages;
  try {
    packages = await listPackages();
  } catch {
    return <LoadError retryHref={PACKAGES_PATH} />;
  }

  if (packages.length === 0) {
    return (
      <EmptyState title="Nenhum pacote ainda">
        Crie um pacote com os exercícios que quer aplicar juntos. Depois escolha para quais alunos liberar.
      </EmptyState>
    );
  }

  return (
    <SearchableRows
      label="Pacotes de exercícios"
      searchLabel="Buscar pacote"
      items={packages.map((item) => ({
        id: item.id,
        text: item.title,
        row: (
          <LinkRow
            href={`${PACKAGES_PATH}/${item.id}`}
            leading={
              <RowIcon>
                <PackageIcon />
              </RowIcon>
            }
            title={item.title}
            description={item.description}
            meta={exerciseCountLabel(item.exercises.length)}
            trailing={
              item.releases.length ? (
                <StatusText tone="success">
                  Liberado para {item.releases.length} {item.releases.length === 1 ? "aluno" : "alunos"}
                </StatusText>
              ) : (
                <StatusText tone="neutral">Ainda não liberado</StatusText>
              )
            }
          />
        ),
      }))}
    />
  );
}

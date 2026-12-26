import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkRow, RowIcon, RowList } from "@/components/ui/row-list";
import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { DeleteSkillGroupButton } from "@/features/skills/components/delete-skill-group-button";
import { Alert } from "@/components/ui/alert";
import { SkillIcon, PlusIcon } from "@/components/ui/icons";
import { listSkillGroups } from "@/features/skills/server/service";
import { SKILLS_PATH } from "@/lib/routes";
import { requireTeacherAccount } from "@/features/account/server/guards";

export const metadata: Metadata = {
  title: "Habilidades",
};

export default function SkillsPage({ searchParams }: PageProps<"/habilidades">) {
  return (
    <>
      <PageHeader
        title="Habilidades"
        description="Grupos com níveis e habilidades, como Inglês → Grammar, Speaking, Listening. Marque nos exercícios o que eles treinam e avalie cada aluno."
        actions={
          <ButtonLink href={`${SKILLS_PATH}/novo`}>
            <PlusIcon /> Novo grupo
          </ButtonLink>
        }
      />
      <Suspense fallback={<PageLoading label="Carregando habilidades…" />}>
        <SkillsContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function SkillsContent({ searchParams }: Pick<PageProps<"/habilidades">, "searchParams">) {
  const [account, params] = await Promise.all([requireTeacherAccount(), searchParams]);
  if (!account) return <LoadError retryHref={SKILLS_PATH} />;

  let groups;
  try {
    groups = await listSkillGroups();
  } catch {
    return <LoadError retryHref={SKILLS_PATH} />;
  }
  groups.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  return (
    <div className="flex flex-col gap-4">
      {params.salvo === "criado" && <Alert tone="success">Grupo criado. Agora marque nos exercícios as habilidades que eles treinam.</Alert>}
      {params.salvo === "editado" && <Alert tone="success">Alterações salvas.</Alert>}
      {groups.length === 0 ? (
        <EmptyState title="Crie seu primeiro grupo de habilidades">
          Dê um nome ao grupo, como Inglês, defina os níveis, do básico ao avançado, e liste as habilidades que você avalia.
        </EmptyState>
      ) : (
        <RowList label="Grupos de habilidades">
          {groups.map((group) => {
            const levels = [...group.levels].sort((a, b) => a.position - b.position);
            const skills = [...group.skills].sort((a, b) => a.position - b.position);
            return (
              <LinkRow
                key={group.id}
                href={`${SKILLS_PATH}/${group.id}`}
                leading={
                  <RowIcon>
                    <SkillIcon />
                  </RowIcon>
                }
                title={group.name}
                description={levels.map((level) => level.name).join(" → ")}
                meta={skills.length ? skills.map((skill) => skill.name).join(", ") : "Nenhuma habilidade ainda"}
                actions={<DeleteSkillGroupButton groupId={group.id} name={group.name} />}
              />
            );
          })}
        </RowList>
      )}
    </div>
  );
}

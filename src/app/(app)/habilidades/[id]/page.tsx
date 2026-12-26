import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { SkillGroupEditor } from "@/features/skills/components/skill-group-editor";
import { AppError } from "@/server/errors";
import { getSkillGroup, listSkillGroups } from "@/features/skills/server/service";
import { SKILLS_PATH } from "@/lib/routes";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { skillGroupToDraft } from "@/features/skills/mappers";

export const metadata: Metadata = {
  title: "Editar grupo de habilidades",
};

export default function EditSkillGroupPage({ params }: PageProps<"/habilidades/[id]">) {
  return (
    <>
      <PageHeader back={{ href: SKILLS_PATH, label: "Habilidades" }} title="Editar grupo de habilidades" />
      <Suspense fallback={<PageLoading />}>
        <EditSkillGroupForm params={params} />
      </Suspense>
    </>
  );
}

async function EditSkillGroupForm({ params }: Pick<PageProps<"/habilidades/[id]">, "params">) {
  const [account, { id }] = await Promise.all([requireTeacherAccount(), params]);
  const retry = `${SKILLS_PATH}/${encodeURIComponent(id)}`;
  if (!account) return <LoadError retryHref={retry} />;

  let data;
  try {
    data = await Promise.all([getSkillGroup(id), listSkillGroups()]);
  } catch (error) {
    if (error instanceof AppError && (error.status === 404 || error.status === 422)) {
      return (
        <div className="max-w-xl rounded-card bg-surface shadow-card p-8">
          <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Grupo não encontrado</h2>
          <p className="mt-2 text-muted">Ele pode ter sido excluído. Volte para a lista para ver suas habilidades.</p>
          <Link href={SKILLS_PATH} className="mt-6 inline-flex font-medium text-primary underline-offset-4 hover:underline">
            Ver habilidades
          </Link>
        </div>
      );
    }
    return <LoadError retryHref={retry} />;
  }
  const [group, groups] = data;
  return (
    <SkillGroupEditor
      groupId={group.id}
      initialDraft={skillGroupToDraft(group)}
      existingNames={groups.filter((other) => other.id !== group.id).map((other) => other.name)}
    />
  );
}

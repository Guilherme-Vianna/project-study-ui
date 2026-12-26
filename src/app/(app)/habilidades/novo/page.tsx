import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { SkillGroupEditor } from "@/features/skills/components/skill-group-editor";
import { listSkillGroups } from "@/features/skills/server/service";
import { SKILLS_PATH } from "@/lib/routes";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { emptySkillGroupDraft } from "@/features/skills/model";

export const metadata: Metadata = {
  title: "Novo grupo de habilidades",
};

export default function NewSkillGroupPage() {
  return (
    <>
      <PageHeader
        back={{ href: SKILLS_PATH, label: "Habilidades" }}
        title="Novo grupo de habilidades"
        description="Começamos com três níveis de exemplo. Renomeie, reordene ou adicione os seus."
      />
      <Suspense fallback={<PageLoading />}>
        <NewSkillGroupForm />
      </Suspense>
    </>
  );
}

async function NewSkillGroupForm() {
  const account = await requireTeacherAccount();
  if (!account) return <LoadError retryHref={`${SKILLS_PATH}/novo`} />;
  let groups;
  try {
    groups = await listSkillGroups();
  } catch {
    return <LoadError retryHref={`${SKILLS_PATH}/novo`} />;
  }
  return <SkillGroupEditor groupId={null} initialDraft={emptySkillGroupDraft()} existingNames={groups.map((group) => group.name)} />;
}

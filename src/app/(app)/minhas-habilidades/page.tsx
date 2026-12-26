import { EmptyState } from "@/components/ui/empty-state";
import { RowList } from "@/components/ui/row-list";
import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { listMySkills } from "@/features/skills/server/service";
import type { StudentSkill } from "@/features/skills/types";
import { MY_SKILLS_PATH } from "@/lib/routes";
import { requireStudentAccount } from "@/features/account/server/guards";
import { formatDate } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Minhas habilidades",
};

export default function MySkillsPage() {
  return (
    <>
      <PageHeader
        title="Minhas habilidades"
        description="O nível que seus professores avaliaram em cada habilidade. Os exercícios mostram quais habilidades eles treinam."
      />
      <Suspense fallback={<PageLoading label="Carregando habilidades…" />}>
        <MySkills />
      </Suspense>
    </>
  );
}

async function MySkills() {
  const account = await requireStudentAccount();
  if (!account) return <LoadError retryHref={MY_SKILLS_PATH} />;

  let skills;
  try {
    skills = await listMySkills();
  } catch {
    return <LoadError retryHref={MY_SKILLS_PATH} />;
  }

  if (skills.length === 0) {
    return (
      <EmptyState title="Nenhuma avaliação ainda">
        Quando seu professor avaliar suas habilidades, como Listening ou Gramática, elas aparecem aqui.
      </EmptyState>
    );
  }

  const groups = new Map<string, { name: string; skills: StudentSkill[] }>();
  for (const item of skills) {
    const group = groups.get(item.skill.group.id) ?? { name: item.skill.group.name, skills: [] };
    group.skills.push(item);
    groups.set(item.skill.group.id, group);
  }
  const sorted = [...groups.entries()].sort((a, b) => a[1].name.localeCompare(b[1].name, "pt-BR"));

  return (
    <div className="flex flex-col gap-6">
      {sorted.map(([groupId, group]) => (
        <section key={groupId} aria-labelledby={`group-${groupId}`}>
          <h2 id={`group-${groupId}`} className="mb-2 font-display text-lg font-semibold tracking-tight text-ink">
            {group.name}
          </h2>
          <RowList>
            {group.skills
              .sort((a, b) => a.skill.name.localeCompare(b.skill.name, "pt-BR"))
              .map((item) => (
                <li key={item.id} className="flex flex-col gap-1 px-4 py-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <p className="font-semibold text-ink">{item.skill.name}</p>
                    <p className="text-ink">
                      {item.level.name} <span className="text-sm text-muted">(nível {item.level.position + 1})</span>
                    </p>
                  </div>
                  {item.level.description && <p className="text-sm text-muted">{item.level.description}</p>}
                  {item.notes && <p className="whitespace-pre-wrap rounded bg-canvas px-3 py-2 text-sm text-ink">{item.notes}</p>}
                  <p className="text-sm text-muted">Atualizado em {formatDate(item.updatedAt)}</p>
                </li>
              ))}
          </RowList>
        </section>
      ))}
    </div>
  );
}

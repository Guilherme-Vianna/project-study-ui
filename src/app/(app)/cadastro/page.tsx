import { ButtonLink } from "@/components/ui/button-link";
import { RowList } from "@/components/ui/row-list";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { profileOf, ROLE_COPY, ROLES, type Role } from "@/features/account/roles";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { HOME_PATH, ONBOARDING_PATH } from "@/lib/routes";
import { loadCurrentAccount } from "@/features/account/server/current-account";

export const metadata: Metadata = {
  title: "Escolha seu perfil",
};

const options: Record<Role, { title: string; description: string }> = {
  teacher: {
    title: "Sou professor",
    description: "Monte planos de estudo, cadastre exercícios e acompanhe o progresso dos seus alunos.",
  },
  student: {
    title: "Sou aluno",
    description: "Siga o plano de estudos do seu professor e marque os exercícios que concluir.",
  },
};

export default function OnboardingPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <RoleChoice />
    </Suspense>
  );
}

async function RoleChoice() {
  const { user, account } = await loadCurrentAccount();
  if (!account) return <LoadError retryHref={ONBOARDING_PATH} />;
  if (account.role) redirect(profileOf(account) ? HOME_PATH : ROLE_COPY[account.role].signupPath);

  const firstName = (account.name ?? user.name ?? "").split(" ")[0];

  return (
    <section className="max-w-3xl">
      <PageHeader
        eyebrow="Primeiro acesso"
        title={firstName ? `${firstName}, como você vai usar o Project Study?` : "Como você vai usar o Project Study?"}
        description="Escolha uma opção. Cada conta é de professor ou de aluno, não as duas."
      />
      <RowList>
        {ROLES.map((role) => (
          <li key={role} className="flex flex-col gap-3 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
            <div>
              <h2 className="font-display text-lg font-semibold tracking-tight text-ink">{options[role].title}</h2>
              <p className="text-muted">{options[role].description}</p>
            </div>
            <ButtonLink href={ROLE_COPY[role].signupPath} variant="secondary" className="shrink-0 self-start sm:self-auto">
              Criar perfil {ROLE_COPY[role].article}
            </ButtonLink>
          </li>
        ))}
      </RowList>
    </section>
  );
}

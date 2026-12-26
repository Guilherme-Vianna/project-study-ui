import { PencilIcon } from "@/components/ui/icons";
import { ButtonLink } from "@/components/ui/button-link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { CompleteProfileCard } from "@/features/account/components/complete-profile-card";
import { ProfileSummary } from "@/features/account/components/profile-summary";
import { Alert } from "@/components/ui/alert";
import { profileOf, ROLE_COPY } from "@/features/account/roles";
import { HOME_PATH, ONBOARDING_PATH, PROFILE_EDIT_PATH, PROFILE_PATH } from "@/lib/routes";
import { loadCurrentAccount } from "@/features/account/server/current-account";

export const metadata: Metadata = {
  title: "Meu perfil",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function ProfilePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageLoading label="Carregando seu perfil…" />}>
      <ProfileView searchParams={searchParams} />
    </Suspense>
  );
}

async function ProfileView({ searchParams }: { searchParams: SearchParams }) {
  const [{ user, account }, params] = await Promise.all([loadCurrentAccount(), searchParams]);
  if (!account) return <LoadError retryHref={PROFILE_PATH} />;
  const profile = profileOf(account);
  if (!account.role || !profile) redirect(ONBOARDING_PATH);

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader
        back={{ href: HOME_PATH, label: "Início" }}
        eyebrow={`Perfil ${ROLE_COPY[account.role].article}`}
        title="Meu perfil"
        description="Seus dados de cadastro. O e-mail vem da sua conta de login e não pode ser alterado aqui."
        actions={
          <ButtonLink
            href={PROFILE_EDIT_PATH}
            
          >
            <PencilIcon />
            Editar perfil
          </ButtonLink>
        }
      />
      {params.salvo && <Alert tone="success">Alterações salvas.</Alert>}
      <CompleteProfileCard profile={profile} />
      <div className="rounded-card bg-surface shadow-card p-6 sm:p-8">
        <ProfileSummary profile={profile} email={account.email ?? user.email} />
      </div>
    </div>
  );
}

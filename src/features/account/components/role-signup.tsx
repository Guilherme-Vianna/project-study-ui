import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { profileOf, ROLE_COPY, type Role } from "@/features/account/roles";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { Alert } from "@/components/ui/alert";
import { HOME_PATH, ONBOARDING_PATH } from "@/lib/routes";
import { loadCurrentAccount } from "@/features/account/server/current-account";
import { invitePath } from "@/features/enrollments/links";
import { registerStudentAction, registerTeacherAction } from "@/features/account/actions";
import { otherRoleMessage } from "@/features/account/action-state";
import { EMPTY_PROFILE, splitDisplayName, todayIso } from "@/features/account/fields";
import { ProfileForm } from "./profile-form";

const actions = {
  teacher: registerTeacherAction,
  student: registerStudentAction,
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export function RoleSignup({ role, searchParams }: { role: Role; searchParams: SearchParams }) {
  const copy = ROLE_COPY[role];
  return (
    <div className="max-w-2xl">
      <PageHeader
        back={{ href: ONBOARDING_PATH, label: "Voltar" }}
        eyebrow={`Cadastro ${copy.article}`}
        title={`Crie seu perfil ${copy.article}`}
        description="Leva menos de um minuto. Só nome e sobrenome são obrigatórios."
      />
      <div className="rounded-3xl border border-border bg-surface p-6 sm:p-8">
        <Suspense fallback={<PageLoading />}>
          <RoleSignupForm role={role} searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function RoleSignupForm({ role, searchParams }: { role: Role; searchParams: SearchParams }) {
  const [{ user, account }, query] = await Promise.all([loadCurrentAccount(), searchParams]);
  const invite = role === "student" && typeof query.convite === "string" ? query.convite : null;
  if (!account) return <LoadError retryHref={ROLE_COPY[role].signupPath} />;
  if (account.role === role && profileOf(account)) redirect(invite ? invitePath(invite) : HOME_PATH);
  if (account.role && account.role !== role) return <Alert tone="error">{otherRoleMessage(role)}</Alert>;

  return (
    <ProfileForm
      action={actions[role]}
      audience={ROLE_COPY[role].audience}
      initialValues={{ ...EMPTY_PROFILE, ...splitDisplayName(account.name ?? user.name) }}
      submitLabel={`Criar perfil ${ROLE_COPY[role].article}`}
      pendingLabel="Criando seu perfil…"
      cancelHref={invite ? invitePath(invite) : ONBOARDING_PATH}
      hiddenFields={invite ? { convite: invite } : undefined}
      today={todayIso()}
    />
  );
}

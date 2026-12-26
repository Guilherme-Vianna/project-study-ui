import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { InviteCreator } from "@/features/enrollments/components/invite-creator";
import { InviteList, type InviteItem } from "@/features/enrollments/components/invite-list";
import type { StudentItem } from "@/features/enrollments/student-filters";
import { StudentList } from "@/features/enrollments/components/student-list";
import { listMyInvites, listMyStudents } from "@/features/enrollments/server/service";
import { listActiveAssignments, listMyPlans } from "@/features/plans/server/service";
import { personName } from "@/lib/people";
import type { Invite } from "@/features/enrollments/types";
import type { Profile } from "@/features/account/types";
import { HOME_PATH, INVITE_PATH, ONBOARDING_PATH, STUDENTS_PATH } from "@/lib/routes";
import { loadCurrentAccount } from "@/features/account/server/current-account";
import { appOrigin, invitePath } from "@/features/enrollments/links";
import { formatDate } from "@/lib/dates";
import { formatMobilePhone } from "@/features/account/fields";

export const metadata: Metadata = {
  title: "Alunos",
};

export default function StudentsPage() {
  return (
    <>
      <PageHeader
        title="Alunos"
        description="Convide alunos por link, encontre quem já estuda com você e gerencie o acesso."
      />
      <Suspense fallback={<PageLoading label="Carregando seus alunos…" />}>
        <StudentsContent />
      </Suspense>
    </>
  );
}

function toStudentItem(student: Profile, plan: string | null): StudentItem {
  const phone = student.mobilePhone ? formatMobilePhone(student.mobilePhone) : null;
  return {
    id: student.id,
    name: personName(student) || "Aluno sem nome",
    phone,
    plan,
    complete: student.profileComplete,
  };
}

function toInviteItem(invite: Invite, origin: string): InviteItem {
  const expired = !invite.revokedAt && !invite.isActive;
  return {
    id: invite.id,
    link: `${origin}${invitePath(invite.token)}`,
    createdLabel: formatDate(invite.createdAt),
    expiresLabel: invite.expiresAt ? formatDate(invite.expiresAt) : null,
    inactiveReason: invite.revokedAt
      ? `desativado em ${formatDate(invite.revokedAt)}`
      : expired && invite.expiresAt
        ? `expirou em ${formatDate(invite.expiresAt)}`
        : null,
  };
}

async function StudentsContent() {
  const { account } = await loadCurrentAccount();
  if (!account) return <LoadError retryHref={STUDENTS_PATH} />;
  if (!account.role) redirect(ONBOARDING_PATH);
  if (account.role !== "teacher") redirect(HOME_PATH);

  let data;
  try {
    data = await Promise.all([listMyStudents(), listMyInvites(), appOrigin(), listMyPlans(), listActiveAssignments()]);
  } catch {
    return <LoadError retryHref={STUDENTS_PATH} />;
  }
  const [students, invites, origin, plans, assignments] = data;
  const planTitles = new Map(plans.map((plan) => [plan.id, plan.title]));
  const planOf = new Map(assignments.map((assignment) => [assignment.studentId, planTitles.get(assignment.planId) ?? null]));

  return (
    <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
      <section aria-labelledby="class-title" className="flex flex-col gap-4">
        <h2 id="class-title" className="sr-only">
          Seus alunos
        </h2>
        <StudentList students={students.map((student) => toStudentItem(student, planOf.get(student.id) ?? null))} />
      </section>

      <section
        aria-labelledby="invite-title"
        className="flex flex-col gap-6 rounded-card bg-surface p-5 shadow-card sm:p-6 xl:sticky xl:top-6"
      >
        <div>
          <h2 id="invite-title" className="font-display text-[1.1875rem] font-semibold tracking-tight text-ink">
            Convidar alunos
          </h2>
          <p className="mt-1 text-sm text-muted">
            Envie o link por WhatsApp ou e-mail. O aluno entra, cria o perfil e confirma.
          </p>
        </div>
        <InviteCreator origin={origin} invitePathPrefix={INVITE_PATH} />
        <InviteList invites={invites.map((invite) => toInviteItem(invite, origin))} />
      </section>
    </div>
  );
}

import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { ButtonLink } from "@/components/ui/button-link";
import { NotFoundNotice } from "@/components/app/not-found-notice";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { PageLoading } from "@/components/app/page-loading";
import { AcceptInviteButton } from "@/features/enrollments/components/accept-invite-button";
import { Alert } from "@/components/ui/alert";
import { AppError } from "@/server/errors";
import { previewInvite } from "@/features/enrollments/server/service";
import { personName } from "@/lib/people";
import type { InvitePreview } from "@/features/enrollments/types";
import { HOME_PATH, STUDENT_SIGNUP_PATH } from "@/lib/routes";
import { loadCurrentAccount } from "@/features/account/server/current-account";
import { invitePath } from "@/features/enrollments/links";
import { formatDate } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Convite",
};

type InvitePageProps = {
  params: Promise<{ token: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function InvitePage({ params, searchParams }: InvitePageProps) {
  return (
    <div className="w-full max-w-xl">
      <Suspense fallback={<PageLoading label="Abrindo convite…" />}>
        <InviteContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function InviteContent({ params, searchParams }: InvitePageProps) {
  const [{ token }, query, { account }] = await Promise.all([params, searchParams, loadCurrentAccount()]);

  let preview: InvitePreview;
  try {
    preview = await previewInvite(token);
  } catch (error) {
    const status = error instanceof AppError ? error.status : 0;
    if (status === 404) {
      return (
        <InviteProblem title="Convite não encontrado">
          Confira se o link foi copiado inteiro ou peça um novo link ao seu professor.
        </InviteProblem>
      );
    }
    if (status === 410) {
      return (
        <InviteProblem title="Este convite não vale mais">
          O link expirou ou foi desativado pelo professor. Peça um novo link a quem te convidou.
        </InviteProblem>
      );
    }
    return (
      <InviteProblem title="Não conseguimos abrir o convite">
        Verifique sua conexão e{" "}
        <Link href={invitePath(token)} className="font-medium text-primary underline underline-offset-4">
          tente de novo
        </Link>
        .
      </InviteProblem>
    );
  }

  const teacherName = personName(preview.teacher) || "Seu professor";
  const role = account?.role ?? null;

  return (
    <Paper variant="outlined" className="p-6 sm:p-8">
      {query.perfil === "criado" && (
        <div className="mb-6">
          <Alert tone="success">Perfil de aluno criado! Agora é só aceitar o convite.</Alert>
        </div>
      )}
      <Typography variant="h1">{teacherName} convidou você para ser aluno</Typography>
      <p className="mt-3 text-muted">
        Ao aceitar, você passa a receber os planos de estudo de quem te convidou e pode acompanhar seu progresso por
        aqui.
        {preview.expiresAt && ` Convite válido até ${formatDate(preview.expiresAt)}.`}
      </p>

      <div className="mt-6">
        {role === "student" && <AcceptInviteButton token={token} />}
        {role === null && (
          <div className="flex flex-col gap-3">
            <ButtonLink href={`${STUDENT_SIGNUP_PATH}?convite=${encodeURIComponent(token)}`} className="self-start">
              Criar perfil de aluno e continuar
            </ButtonLink>
            <p className="text-sm text-muted">Leva menos de um minuto. Depois você volta para este convite.</p>
          </div>
        )}
        {role === "teacher" && (
          <div className="flex flex-col gap-4">
            <Alert tone="info">
              Este convite é para alunos, e você está conectado com uma conta de professor. Para aceitar, saia e
              entre com a conta do aluno.
            </Alert>
            <ButtonLink href={HOME_PATH} variant="secondary" className="self-start">
              Voltar ao início
            </ButtonLink>
          </div>
        )}
      </div>
    </Paper>
  );
}

function InviteProblem({ title, children }: { title: string; children: ReactNode }) {
  return (
    <NotFoundNotice title={title} href={HOME_PATH} action="Ir para o início">
      {children}
    </NotFoundNotice>
  );
}

import { EmptyState } from "@/components/ui/empty-state";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { LinkRow, RowList } from "@/components/ui/row-list";
import { ButtonLink } from "@/components/ui/button-link";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { CorrectnessBadge, ReviewBadge } from "@/features/attempts/components/attempt-parts";
import { ReviewFilters } from "@/features/attempts/components/review-filters";
import { listAttempts } from "@/features/attempts/server/service";
import type { Attempt } from "@/features/attempts/types";
import { listMyStudents } from "@/features/enrollments/server/service";
import { personName } from "@/lib/people";
import { listMyExercises } from "@/features/exercises/server/service";
import { REVIEWS_PATH } from "@/lib/routes";
import { reviewsHref, savedNotice, statusFromParam } from "@/features/attempts/model";
import { formatHours } from "@/features/exercises/model";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { formatDateTime } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Correções",
};

const PAGE_SIZE = 20;

export default function ReviewsPage({ searchParams }: PageProps<"/correcoes">) {
  return (
    <>
      <PageHeader
        title="Correções"
        description="Respostas dos seus alunos. Aprove ou rejeite com um comentário; o aluno vê na hora."
      />
      <Suspense fallback={<PageLoading label="Carregando respostas…" />}>
        <ReviewsContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function param(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

async function ReviewsContent({ searchParams }: Pick<PageProps<"/correcoes">, "searchParams">) {
  const [account, params] = await Promise.all([requireTeacherAccount(), searchParams]);
  if (!account) return <LoadError retryHref={REVIEWS_PATH} />;

  const status = statusFromParam(params.status);
  const studentId = param(params.aluno);
  const exerciseId = param(params.exercicio);
  const packageId = param(params.pacote);
  const page = Math.max(1, Number.parseInt(param(params.pagina), 10) || 1);
  const retry = reviewsHref({ status, studentId, exerciseId, packageId, page });

  let data;
  try {
    data = await Promise.all([
      listAttempts(
        { reviewStatus: status === "all" ? undefined : status, studentId: studentId || undefined, exerciseId: exerciseId || undefined, packageId: packageId || undefined },
        { offset: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE },
      ),
      listMyStudents(),
      listMyExercises(),
    ]);
  } catch {
    return <LoadError retryHref={retry} />;
  }
  const [result, students, exercises] = data;
  const studentNames = new Map(students.map((student) => [student.id, personName(student) || "Aluno sem nome"]));
  const exerciseById = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  const pages = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
  const filtered = Boolean(studentId || exerciseId || packageId);

  return (
    <div className="flex flex-col gap-4">
      {savedNotice(params.salvo) && <Alert tone="success">{savedNotice(params.salvo)}</Alert>}
      <ReviewFilters
        status={status}
        studentId={studentId}
        exerciseId={exerciseId}
        students={[...studentNames].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))}
        exercises={exercises.map(({ id, title }) => ({ id, title })).sort((a, b) => a.title.localeCompare(b.title, "pt-BR"))}
      />
      {packageId && (
        <p className="text-sm text-muted">
          Mostrando só respostas de um pacote.{" "}
          <Link href={reviewsHref({ status, studentId, exerciseId })} className="font-medium text-primary underline-offset-4 hover:underline">
            Ver todas
          </Link>
        </p>
      )}
      <p aria-live="polite" className="text-sm text-muted">
        {result.total} {result.total === 1 ? "resposta" : "respostas"}
      </p>

      {result.items.length === 0 ? (
        <EmptyState
          title={status === "pending" && !filtered ? "Nada para corrigir agora" : "Nenhuma resposta encontrada"}
          action={
            filtered && (
              <ButtonLink variant="secondary" href={reviewsHref({ status })}>
                Limpar filtros
              </ButtonLink>
            )
          }
        >
          {status === "pending" && !filtered
            ? "Quando seus alunos responderem exercícios, as respostas aparecem aqui."
            : "Tente outra situação ou limpe os filtros."}
        </EmptyState>
      ) : (
        <RowList label="Respostas">
          {result.items.map((attempt) => {
            const name = studentNames.get(attempt.studentId) ?? "Ex-aluno";
            return (
              <LinkRow
                key={attempt.id}
                href={`${REVIEWS_PATH}/${attempt.id}`}
                leading={<Avatar name={name} />}
                title={exerciseById.get(attempt.exerciseId)?.title ?? "Exercício excluído"}
                description={firstText(attempt)}
                meta={[name, formatDateTime(attempt.submittedAt), formatHours(attempt.hours), attempt.packageId && "Pacote"].filter(Boolean).join(" · ")}
                trailing={
                  <>
                    <CorrectnessBadge isCorrect={attempt.isCorrect} />
                    {status !== attempt.reviewStatus && <ReviewBadge status={attempt.reviewStatus} />}
                  </>
                }
              />
            );
          })}
        </RowList>
      )}

      {pages > 1 && (
        <nav aria-label="Páginas" className="flex items-center justify-between gap-3">
          {page > 1 ? (
            <Link href={reviewsHref({ status, studentId, exerciseId, packageId, page: page - 1 })} className="font-medium text-primary underline-offset-4 hover:underline">
              ← Anteriores
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm text-muted">
            Página {page} de {pages}
          </span>
          {page < pages ? (
            <Link href={reviewsHref({ status, studentId, exerciseId, packageId, page: page + 1 })} className="font-medium text-primary underline-offset-4 hover:underline">
              Próximas →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}

function firstText(attempt: Attempt) {
  return attempt.answers.find((answer) => answer.answerText)?.answerText ?? null;
}

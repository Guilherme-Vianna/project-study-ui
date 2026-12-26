import { NotFoundNotice } from "@/components/app/not-found-notice";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Panel } from "@/components/ui/panel";
import { ButtonLink } from "@/components/ui/button-link";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { AttemptAnswers, CorrectnessBadge, ExerciseStatement, ReviewBadge } from "@/features/attempts/components/attempt-parts";
import { ReviewForm } from "@/features/attempts/components/review-form";
import { getAttempt, listAttempts } from "@/features/attempts/server/service";
import { AppError } from "@/server/errors";
import { listMyStudents } from "@/features/enrollments/server/service";
import { personName } from "@/lib/people";
import { getExercise } from "@/features/exercises/server/service";
import { EXERCISES_PATH, REVIEWS_PATH, STUDENTS_PATH } from "@/lib/routes";
import { reviewsHref, savedNotice } from "@/features/attempts/model";
import { formatHours } from "@/features/exercises/model";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { formatDateTime } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Corrigir resposta",
};

export default function ReviewPage({ params, searchParams }: PageProps<"/correcoes/[id]">) {
  return (
    <Suspense fallback={<PageLoading label="Carregando resposta…" />}>
      <ReviewDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function NotFound() {
  return (
    <NotFoundNotice title="Resposta não encontrada" href={REVIEWS_PATH} action="Ver correções">
      Ela não é de um dos seus planos ou não existe mais.
    </NotFoundNotice>
  );
}

async function ReviewDetail({ params, searchParams }: PageProps<"/correcoes/[id]">) {
  const [account, { id }, query] = await Promise.all([requireTeacherAccount(), params, searchParams]);
  const href = `${REVIEWS_PATH}/${encodeURIComponent(id)}`;
  if (!account) return <LoadError retryHref={href} />;

  let attempt;
  try {
    attempt = await getAttempt(id);
  } catch (error) {
    if (error instanceof AppError && (error.status === 404 || error.status === 422)) return <NotFound />;
    return <LoadError retryHref={href} />;
  }

  let data;
  try {
    data = await Promise.all([
      getExercise(attempt.exerciseId).catch((error) => {
        if (error instanceof AppError && error.status === 404) return null;
        throw error;
      }),
      listMyStudents(),
      listAttempts({ reviewStatus: "pending" }, { limit: 2 }),
    ]);
  } catch {
    return <LoadError retryHref={href} />;
  }
  const [exercise, students, pending] = data;
  const student = students.find((item) => item.id === attempt.studentId);
  const name = student ? personName(student) || "Aluno sem nome" : "Ex-aluno";
  const nextPending = pending.items.find((item) => item.id !== attempt.id);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={{ href: REVIEWS_PATH, label: "Correções" }}
        leading={<Avatar name={name} className="size-13 text-lg" />}
        eyebrow={`Resposta de ${name}`}
        title={exercise?.title ?? "Exercício excluído"}
        actions={
          nextPending && (
            <ButtonLink
              href={`${REVIEWS_PATH}/${nextPending.id}`}
              variant="secondary"
            >
              Pular para a próxima
            </ButtonLink>
          )
        }
      />

      {savedNotice(query.salvo) && <Alert tone="success">{savedNotice(query.salvo)} Esta é a próxima.</Alert>}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Panel
            title="Resposta do aluno"
            action={
              <div className="flex flex-wrap gap-3">
                <CorrectnessBadge isCorrect={attempt.isCorrect} />
                <ReviewBadge status={attempt.reviewStatus} />
              </div>
            }
          >
            <p className="text-sm text-muted">
              Enviada em {formatDateTime(attempt.submittedAt)} · {formatHours(attempt.hours)} de estudo
              {attempt.packageId ? " · Pacote de exercícios" : ""}
            </p>
            {exercise ? (
              <AttemptAnswers questions={exercise.questions} answers={attempt.answers} showExpected />
            ) : (
              <p className="text-sm text-muted">O exercício foi excluído, então as questões não podem ser mostradas.</p>
            )}
          </Panel>

          {exercise && (
            <Panel
              title="Enunciado"
              action={
                <Link href={`${EXERCISES_PATH}/${exercise.id}`} className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                  Editar exercício
                </Link>
              }
            >
              <ExerciseStatement statement={exercise.statement} images={exercise.images} />
              {exercise.skills.length > 0 && (
                <p className="text-sm text-muted">Treina: {exercise.skills.map((skill) => skill.name).join(", ")}</p>
              )}
            </Panel>
          )}
        </div>

        <Panel
          title="Sua correção"
          description={attempt.reviewedAt ? `Última correção em ${formatDateTime(attempt.reviewedAt)}` : undefined}
          className="xl:sticky xl:top-6"
        >
          <ReviewForm
            key={attempt.id}
            attemptId={attempt.id}
            nextHref={nextPending ? `${REVIEWS_PATH}/${nextPending.id}` : null}
            status={attempt.reviewStatus} feedback={attempt.feedback} />
          <div className="flex flex-col gap-1 border-t border-border pt-4 text-sm">
            {student && (
              <Link href={`${STUDENTS_PATH}/${student.id}`} className="font-medium text-primary underline-offset-4 hover:underline">
                Ver perfil e habilidades de {name}
              </Link>
            )}
            <Link
              href={reviewsHref({ status: "all", studentId: attempt.studentId, exerciseId: attempt.exerciseId })}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Outras respostas deste aluno neste exercício
            </Link>
          </div>
        </Panel>
      </div>
    </div>
  );
}

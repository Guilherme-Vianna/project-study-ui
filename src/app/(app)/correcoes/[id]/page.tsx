import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { AttemptAnswers, Chips, CorrectnessBadge, ExerciseStatement, ReviewBadge } from "@/features/attempts/components/attempt-parts";
import { ReviewForm } from "@/features/attempts/components/review-form";
import { getAttempt, listAttempts } from "@/features/attempts/server/service";
import { AppError } from "@/server/errors";
import { listMyStudents } from "@/features/enrollments/server/service";
import { personName } from "@/lib/people";
import { getExercise } from "@/features/exercises/server/service";
import { EXERCISES_PATH, REVIEWS_PATH, STUDENTS_PATH } from "@/lib/routes";
import { reviewsHref } from "@/features/attempts/model";
import { formatHours } from "@/features/exercises/model";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { formatDateTime } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Corrigir resposta",
};

export default function ReviewPage({ params }: PageProps<"/correcoes/[id]">) {
  return (
    <Suspense fallback={<PageLoading label="Carregando resposta…" />}>
      <ReviewDetail params={params} />
    </Suspense>
  );
}

function NotFound() {
  return (
    <div className="max-w-xl rounded-3xl border border-border bg-surface p-8">
      <h1 className="text-xl font-semibold text-ink">Resposta não encontrada</h1>
      <p className="mt-2 text-muted">Ela não é de um dos seus planos ou não existe mais.</p>
      <Link href={REVIEWS_PATH} className="mt-6 inline-flex font-medium text-primary underline-offset-4 hover:underline">
        Ver correções
      </Link>
    </div>
  );
}

async function ReviewDetail({ params }: Pick<PageProps<"/correcoes/[id]">, "params">) {
  const [account, { id }] = await Promise.all([requireTeacherAccount(), params]);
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
        eyebrow={`Resposta de ${name}`}
        title={exercise?.title ?? "Exercício excluído"}
        actions={
          nextPending && (
            <Link
              href={`${REVIEWS_PATH}/${nextPending.id}`}
              className="inline-flex h-12 items-center rounded-full border border-border bg-surface px-5 font-medium text-ink hover:border-border-strong hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Próxima para corrigir →
            </Link>
          )
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex min-w-0 flex-col gap-6">
          <section aria-labelledby="answer-title" className="flex flex-col gap-4 rounded-3xl border border-border bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="answer-title" className="mr-auto text-lg font-semibold text-ink">
                Resposta do aluno
              </h2>
              <CorrectnessBadge isCorrect={attempt.isCorrect} />
              <ReviewBadge status={attempt.reviewStatus} />
            </div>
            <p className="text-sm text-muted">
              Enviada em {formatDateTime(attempt.submittedAt)} · {formatHours(attempt.hours)} de estudo
              {attempt.packageId ? " · Pacote de exercícios" : ""}
            </p>
            {exercise ? (
              <AttemptAnswers questions={exercise.questions} answers={attempt.answers} showExpected />
            ) : (
              <p className="text-sm text-muted">O exercício foi excluído, então as questões não podem ser mostradas.</p>
            )}
          </section>

          {exercise && (
            <section aria-labelledby="statement-title" className="flex flex-col gap-4 rounded-3xl border border-border bg-surface p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 id="statement-title" className="text-lg font-semibold text-ink">
                  Enunciado
                </h2>
                <Link href={`${EXERCISES_PATH}/${exercise.id}`} className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                  Editar exercício
                </Link>
              </div>
              <ExerciseStatement statement={exercise.statement} images={exercise.images} />
              <Chips items={exercise.skills.map((skill) => ({ id: skill.id, name: skill.name }))} tone="skill" />
            </section>
          )}
        </div>

        <section aria-labelledby="review-title" className="flex flex-col gap-4 rounded-3xl border border-border bg-surface p-5 sm:p-6 lg:sticky lg:top-24">
          <h2 id="review-title" className="text-lg font-semibold text-ink">
            Sua correção
          </h2>
          {attempt.reviewedAt && <p className="-mt-2 text-sm text-muted">Última correção em {formatDateTime(attempt.reviewedAt)}</p>}
          <ReviewForm attemptId={attempt.id} status={attempt.reviewStatus} feedback={attempt.feedback} />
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
        </section>
      </div>
    </div>
  );
}

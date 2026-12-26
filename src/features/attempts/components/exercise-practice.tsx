import { PageHeader } from "@/components/app/page-header";
import { AttemptForm } from "./attempt-form";
import { AttemptAnswers, CorrectnessBadge, ExerciseStatement, Feedback, ReviewBadge } from "./attempt-parts";
import type { Attempt, StudentExercise, StudentExerciseEntry } from "@/features/attempts/types";
import { exerciseKindLabel, formatHours, questionCountLabel, questionTypes } from "@/features/exercises/model";
import { formatDateTime } from "@/lib/dates";

type ExercisePracticeProps = {
  entry: StudentExerciseEntry;
  attempts: Attempt[];
  back: { href: string; label: string };
  packageId?: string | null;
};

export function ExercisePractice({ entry, attempts, back, packageId = null }: ExercisePracticeProps) {
  const { exercise, attemptsCount, locked } = entry;
  const questions = [...exercise.questions].sort((a, b) => a.position - b.position);
  const several = questions.length > 1;
  const latest = attempts[0];
  const kind = exerciseKindLabel(questionTypes(questions));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader back={back} eyebrow={several ? `${kind} · ${questionCountLabel(questions.length)}` : kind} title={exercise.title} />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          {(exercise.statement || exercise.images.length > 0 || !several) && (
            <section aria-label="Enunciado" className="flex flex-col gap-4 rounded-card bg-surface shadow-card p-5 sm:p-6">
              <ExerciseStatement statement={exercise.statement ?? (several ? null : questions[0]?.statement ?? null)} images={exercise.images} />
              <Meta exercise={exercise} />
            </section>
          )}

          <section aria-labelledby="answer-title" className="flex flex-col gap-4 rounded-card bg-surface shadow-card p-5 sm:p-6">
            <h2 id="answer-title" className="font-display text-lg font-semibold tracking-tight text-ink">
              {locked ? "Seu resultado" : several ? "Questões" : "Responder"}
            </h2>
            {locked && latest ? (
              <LockedResult questions={questions} attempt={latest} />
            ) : (
              <AttemptForm
                exerciseId={exercise.id}
                packageId={packageId}
                estimatedHours={exercise.estimatedHours}
                attemptsCount={attemptsCount}
                questions={questions.map((question) => ({
                  id: question.id,
                  type: question.type,
                  statement: several || exercise.statement ? question.statement : null,
                  options: [...question.options].sort((a, b) => a.position - b.position),
                }))}
              />
            )}
          </section>
        </div>

        <section aria-labelledby="history-title" className="flex flex-col gap-4 rounded-card bg-surface shadow-card p-5 xl:sticky xl:top-6">
          <h2 id="history-title" className="font-display text-lg font-semibold tracking-tight text-ink">
            Suas respostas
          </h2>
          {attempts.length === 0 ? (
            <p className="text-sm text-muted">Você ainda não respondeu este exercício.</p>
          ) : (
            <ol className="flex flex-col gap-3">
              {attempts.map((attempt, index) => {
                const texts = attempt.answers.filter((answer) => answer.answerText).map((answer) => answer.answerText);
                return (
                  <li key={attempt.id} className="flex flex-col gap-2 rounded border border-border p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-ink">#{attempts.length - index}</span>
                      <ReviewBadge status={attempt.reviewStatus} />
                      <CorrectnessBadge isCorrect={attempt.isCorrect} />
                    </div>
                    <p className="text-xs text-muted">
                      {formatDateTime(attempt.submittedAt)} · {formatHours(attempt.hours)}
                    </p>
                    {texts.length > 0 && <p className="line-clamp-4 whitespace-pre-wrap text-sm text-ink/80">{texts.join("\n")}</p>}
                    {attempt.feedback ? (
                      <Feedback text={attempt.feedback} />
                    ) : (
                      attempt.reviewStatus === "pending" && <p className="text-xs text-muted">O professor ainda não corrigiu.</p>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}

function Meta({ exercise }: { exercise: StudentExercise }) {
  if (!exercise.estimatedHours && !exercise.subjects.length && !exercise.skills.length) return null;
  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4">
      {exercise.estimatedHours && <p className="text-sm text-muted">Tempo estimado: {formatHours(exercise.estimatedHours)}</p>}
      {exercise.subjects.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-medium text-muted">Assuntos</p>
          <p className="text-sm text-ink">{exercise.subjects.map((subject) => subject.name).join(", ")}</p>
        </div>
      )}
      {exercise.skills.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-medium text-muted">Habilidades que este exercício treina</p>
          <p className="text-sm text-ink">{exercise.skills.map((skill) => `${skill.name} (${skill.group.name})`).join(", ")}</p>
        </div>
      )}
    </div>
  );
}

function LockedResult({ questions, attempt }: { questions: StudentExercise["questions"]; attempt: Attempt }) {
  const graded = attempt.answers.filter((answer) => answer.isCorrect !== null);
  const right = graded.filter((answer) => answer.isCorrect).length;
  const allRight = right === graded.length;
  return (
    <div className="flex flex-col gap-4">
      <div
        role="status"
        className={`rounded border px-4 py-3 text-sm ${
          allRight ? "border-success/40 bg-success-soft text-success-strong" : "border-danger/30 bg-danger-soft text-danger"
        }`}
      >
        {graded.length > 1
          ? `Você acertou ${right} de ${graded.length} questões de múltipla escolha. `
          : allRight
            ? "Você acertou! "
            : "Não foi dessa vez. "}
        <span className="text-ink">
          As alternativas corretas estão em verde. Exercícios com múltipla escolha valem uma resposta só.
          {attempt.answers.some((answer) => answer.questionType === "open_answer") && " As respostas abertas vão para o professor corrigir."}
        </span>
      </div>
      <AttemptAnswers questions={questions} answers={attempt.answers} />
    </div>
  );
}

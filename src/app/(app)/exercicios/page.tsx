import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { ExerciseBoard, NEW_EXERCISE_LINK } from "@/features/exercises/components/exercise-board";
import { Alert } from "@/components/ui/alert";
import { PlusIcon } from "@/components/ui/icons";
import { listMyExercises } from "@/features/exercises/server/service";
import { listMySubjects } from "@/features/subjects/server/service";
import { EXERCISES_PATH } from "@/lib/routes";
import { formatHours, questionTypes } from "@/features/exercises/model";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { formatDate } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Exercícios",
};

export default function ExercisesPage({ searchParams }: PageProps<"/exercicios">) {
  return (
    <>
      <PageHeader
        title="Exercícios"
        description="Questões de múltipla escolha ou de resposta aberta. Os alunos veem as que têm algum assunto do plano deles."
        actions={
          <Link href={`${EXERCISES_PATH}/novo`} className={NEW_EXERCISE_LINK}>
            <PlusIcon />
            Novo exercício
          </Link>
        }
      />
      <Suspense fallback={<PageLoading label="Carregando exercícios…" />}>
        <ExercisesContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ExercisesContent({ searchParams }: Pick<PageProps<"/exercicios">, "searchParams">) {
  const [account, params] = await Promise.all([requireTeacherAccount(), searchParams]);
  if (!account) return <LoadError retryHref={EXERCISES_PATH} />;

  let data;
  try {
    data = await Promise.all([listMyExercises(), listMySubjects()]);
  } catch {
    return <LoadError retryHref={EXERCISES_PATH} />;
  }
  const [exercises, subjects] = data;
  const saved = params.salvo;

  return (
    <div className="flex flex-col gap-4">
      {saved === "criado" && <Alert tone="success">Exercício criado.</Alert>}
      {saved === "editado" && <Alert tone="success">Alterações salvas.</Alert>}
      <ExerciseBoard
        subjects={subjects.map(({ id, name }) => ({ id, name }))}
        exercises={exercises.map((exercise) => ({
          id: exercise.id,
          title: exercise.title,
          types: questionTypes(exercise.questions),
          questionCount: exercise.questions.length,
          statementPreview: (exercise.statement ?? exercise.questions[0]?.statement)?.slice(0, 300) ?? null,
          subjects: exercise.subjects,
          skills: exercise.skills,
          hoursLabel: exercise.estimatedHours ? formatHours(exercise.estimatedHours) : null,
          imageCount:
            exercise.images.length +
            exercise.questions.reduce((total, question) => total + question.options.filter((option) => option.image).length, 0),
          updatedAt: exercise.updatedAt,
          updatedLabel: formatDate(exercise.updatedAt),
        }))}
      />
    </div>
  );
}

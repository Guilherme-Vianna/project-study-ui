import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { ExerciseEditor } from "@/features/exercises/components/exercise-editor";
import { AppError } from "@/server/errors";
import { getExercise } from "@/features/exercises/server/service";
import { listSkillGroups } from "@/features/skills/server/service";
import { listMySubjects } from "@/features/subjects/server/service";
import { EXERCISES_PATH } from "@/lib/routes";
import { draftFromExercise } from "@/features/exercises/mappers";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { toSkillGroupOptions } from "@/features/skills/mappers";

export const metadata: Metadata = {
  title: "Editar exercício",
};

export default function EditExercisePage({ params }: PageProps<"/exercicios/[id]">) {
  return (
    <>
      <PageHeader back={{ href: EXERCISES_PATH, label: "Exercícios" }} title="Editar exercício" />
      <Suspense fallback={<PageLoading />}>
        <EditExerciseForm params={params} />
      </Suspense>
    </>
  );
}

async function EditExerciseForm({ params }: Pick<PageProps<"/exercicios/[id]">, "params">) {
  const [account, { id }] = await Promise.all([requireTeacherAccount(), params]);
  const retry = `${EXERCISES_PATH}/${encodeURIComponent(id)}`;
  if (!account) return <LoadError retryHref={retry} />;

  let data;
  try {
    data = await Promise.all([getExercise(id), listMySubjects(), listSkillGroups()]);
  } catch (error) {
    if (error instanceof AppError && (error.status === 404 || error.status === 422)) {
      return (
        <div className="max-w-xl rounded-3xl border border-border bg-surface p-8">
          <h2 className="text-xl font-semibold text-ink">Exercício não encontrado</h2>
          <p className="mt-2 text-muted">Ele pode ter sido excluído. Volte para a lista para ver seus exercícios.</p>
          <Link href={EXERCISES_PATH} className="mt-6 inline-flex font-medium text-primary underline-offset-4 hover:underline">
            Ver exercícios
          </Link>
        </div>
      );
    }
    return <LoadError retryHref={retry} />;
  }
  const [exercise, subjects, groups] = data;
  return (
    <ExerciseEditor
      exerciseId={exercise.id}
      initialDraft={draftFromExercise(exercise)}
      subjects={subjects.map(({ id: subjectId, name }) => ({ id: subjectId, name }))}
      skillGroups={toSkillGroupOptions(groups)}
    />
  );
}

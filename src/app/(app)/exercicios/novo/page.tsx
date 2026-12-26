import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { ExerciseEditor } from "@/features/exercises/components/exercise-editor";
import { listSkillGroups } from "@/features/skills/server/service";
import { listMySubjects } from "@/features/subjects/server/service";
import { EXERCISES_PATH } from "@/lib/routes";
import { emptyDraft } from "@/features/exercises/model";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { toSkillGroupOptions } from "@/features/skills/mappers";

export const metadata: Metadata = {
  title: "Novo exercício",
};

export default function NewExercisePage() {
  return (
    <>
      <PageHeader back={{ href: EXERCISES_PATH, label: "Exercícios" }} title="Novo exercício" />
      <Suspense fallback={<PageLoading />}>
        <NewExerciseForm />
      </Suspense>
    </>
  );
}

async function NewExerciseForm() {
  const account = await requireTeacherAccount();
  if (!account) return <LoadError retryHref={`${EXERCISES_PATH}/novo`} />;
  let data;
  try {
    data = await Promise.all([listMySubjects(), listSkillGroups()]);
  } catch {
    return <LoadError retryHref={`${EXERCISES_PATH}/novo`} />;
  }
  const [subjects, groups] = data;
  return (
    <ExerciseEditor
      exerciseId={null}
      initialDraft={emptyDraft()}
      subjects={subjects.map(({ id, name }) => ({ id, name }))}
      skillGroups={toSkillGroupOptions(groups)}
    />
  );
}

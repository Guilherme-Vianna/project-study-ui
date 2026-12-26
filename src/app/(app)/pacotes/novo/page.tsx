import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { PackageEditor } from "@/features/packages/components/package-editor";
import { listMyExercises } from "@/features/exercises/server/service";
import { PACKAGES_PATH } from "@/lib/routes";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { toPackageExerciseOptions } from "@/features/packages/mappers";
import { emptyPackageDraft } from "@/features/packages/model";

export const metadata: Metadata = {
  title: "Novo pacote",
};

export default function NewPackagePage() {
  return (
    <>
      <PageHeader
        back={{ href: PACKAGES_PATH, label: "Pacotes" }}
        title="Novo pacote"
        description="Dê um nome, escolha os exercícios e a ordem. Você libera para os alunos depois de criar."
      />
      <Suspense fallback={<PageLoading />}>
        <NewPackageForm />
      </Suspense>
    </>
  );
}

async function NewPackageForm() {
  const account = await requireTeacherAccount();
  if (!account) return <LoadError retryHref={`${PACKAGES_PATH}/novo`} />;
  let exercises;
  try {
    exercises = await listMyExercises();
  } catch {
    return <LoadError retryHref={`${PACKAGES_PATH}/novo`} />;
  }
  return (
    <PackageEditor
      packageId={null}
      initialDraft={emptyPackageDraft()}
      exercises={toPackageExerciseOptions(exercises)}
      cancelHref={PACKAGES_PATH}
    />
  );
}

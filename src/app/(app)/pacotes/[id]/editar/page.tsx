import { toExerciseListOptions } from "@/features/exercises/mappers";
import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { PackageEditor } from "@/features/packages/components/package-editor";
import { PackageNotFound } from "@/features/packages/components/package-not-found";
import { AppError } from "@/server/errors";
import { listMyExercises } from "@/features/exercises/server/service";
import { getPackage } from "@/features/packages/server/service";
import { PACKAGES_PATH } from "@/lib/routes";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { draftFromPackage } from "@/features/packages/mappers";

export const metadata: Metadata = {
  title: "Editar pacote",
};

export default function EditPackagePage({ params }: PageProps<"/pacotes/[id]/editar">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <EditPackage params={params} />
    </Suspense>
  );
}

async function EditPackage({ params }: Pick<PageProps<"/pacotes/[id]/editar">, "params">) {
  const [account, { id }] = await Promise.all([requireTeacherAccount(), params]);
  const href = `${PACKAGES_PATH}/${encodeURIComponent(id)}`;
  if (!account) return <LoadError retryHref={`${href}/editar`} />;
  let data;
  try {
    data = await Promise.all([getPackage(id), listMyExercises()]);
  } catch (error) {
    if (error instanceof AppError && (error.status === 404 || error.status === 422)) return <PackageNotFound />;
    return <LoadError retryHref={`${href}/editar`} />;
  }
  const [item, exercises] = data;
  return (
    <>
      <PageHeader back={{ href, label: item.title }} title="Editar pacote" />
      <PackageEditor
        packageId={item.id}
        initialDraft={draftFromPackage(item)}
        exercises={toExerciseListOptions(exercises)}
        cancelHref={href}
      />
    </>
  );
}

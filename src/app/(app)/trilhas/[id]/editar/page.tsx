import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { LearningPathEditor } from "@/features/learning-paths/components/learning-path-editor";
import { LearningPathNotFound } from "@/features/learning-paths/components/learning-path-not-found";
import { draftFromLearningPath } from "@/features/learning-paths/mappers";
import { loadEditorOptions } from "@/features/learning-paths/server/editor-options";
import { getLearningPath } from "@/features/learning-paths/server/service";
import { LEARNING_PATHS_PATH } from "@/lib/routes";
import { AppError } from "@/server/errors";

export const metadata: Metadata = { title: "Editar trilha" };

export default function EditLearningPathPage({ params }: PageProps<"/trilhas/[id]/editar">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <EditLearningPathForm params={params} />
    </Suspense>
  );
}

async function EditLearningPathForm({ params }: Pick<PageProps<"/trilhas/[id]/editar">, "params">) {
  const [account, { id }] = await Promise.all([requireTeacherAccount(), params]);
  const href = `${LEARNING_PATHS_PATH}/${encodeURIComponent(id)}`;
  if (!account) return <LoadError retryHref={`${href}/editar`} />;
  let data;
  try {
    data = await Promise.all([getLearningPath(id), loadEditorOptions()]);
  } catch (error) {
    if (error instanceof AppError && (error.status === 404 || error.status === 422)) return <LearningPathNotFound />;
    return <LoadError retryHref={`${href}/editar`} />;
  }
  const [path, options] = data;
  return (
    <>
      <PageHeader back={{ href, label: path.title }} title="Editar trilha" />
      <LearningPathEditor pathId={path.id} initialDraft={draftFromLearningPath(path)} {...options} />
    </>
  );
}

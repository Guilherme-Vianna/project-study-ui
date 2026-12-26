import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { LearningPathEditor } from "@/features/learning-paths/components/learning-path-editor";
import { emptyLearningPathDraft } from "@/features/learning-paths/model";
import { loadEditorOptions } from "@/features/learning-paths/server/editor-options";
import { LEARNING_PATHS_PATH } from "@/lib/routes";

export const metadata: Metadata = { title: "Nova trilha" };

export default function NewLearningPathPage() {
  return (
    <>
      <PageHeader back={{ href: LEARNING_PATHS_PATH, label: "Trilhas" }} title="Nova trilha" />
      <Suspense fallback={<PageLoading />}>
        <NewLearningPathForm />
      </Suspense>
    </>
  );
}

async function NewLearningPathForm() {
  const retry = `${LEARNING_PATHS_PATH}/novo`;
  const account = await requireTeacherAccount();
  if (!account) return <LoadError retryHref={retry} />;
  let options;
  try {
    options = await loadEditorOptions();
  } catch {
    return <LoadError retryHref={retry} />;
  }
  return <LearningPathEditor pathId={null} initialDraft={emptyLearningPathDraft()} {...options} />;
}

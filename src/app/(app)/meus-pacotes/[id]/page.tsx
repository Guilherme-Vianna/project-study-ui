import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { PackageNotFound } from "@/features/packages/components/package-not-found";
import { PracticeList } from "@/features/attempts/components/practice-list";
import { AppError } from "@/server/errors";
import { getMyPackage } from "@/features/packages/server/service";
import { MY_PACKAGES_PATH } from "@/lib/routes";
import { requireStudentAccount } from "@/features/account/server/guards";
import { formatHours, questionTypes } from "@/features/exercises/model";
import { formatDate } from "@/lib/dates";
import { exerciseCountLabel } from "@/features/packages/model";

export const metadata: Metadata = {
  title: "Pacote de exercícios",
};

export default function MyPackagePage({ params }: PageProps<"/meus-pacotes/[id]">) {
  return (
    <Suspense fallback={<PageLoading label="Carregando pacote…" />}>
      <MyPackage params={params} />
    </Suspense>
  );
}

async function MyPackage({ params }: Pick<PageProps<"/meus-pacotes/[id]">, "params">) {
  const [account, { id }] = await Promise.all([requireStudentAccount(), params]);
  const href = `${MY_PACKAGES_PATH}/${encodeURIComponent(id)}`;
  if (!account) return <LoadError retryHref={href} />;
  let item;
  try {
    item = await getMyPackage(id);
  } catch (error) {
    if (error instanceof AppError && (error.status === 404 || error.status === 422)) {
      return (
        <PackageNotFound
          href={MY_PACKAGES_PATH}
          message="Este pacote não está liberado para você. Volte para ver os pacotes disponíveis."
        />
      );
    }
    return <LoadError retryHref={href} />;
  }
  const subjects = new Map(item.exercises.flatMap(({ exercise }) => exercise.subjects.map((subject) => [subject.id, subject])));

  return (
    <>
      <PageHeader
        back={{ href: MY_PACKAGES_PATH, label: "Pacotes" }}
        eyebrow={`${exerciseCountLabel(item.exercises.length)} · liberado em ${formatDate(item.releasedAt)}`}
        title={item.title}
        description={item.description ?? undefined}
      />
      <PracticeList
        basePath={href}
        subjects={[...subjects.values()].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))}
        emptyMessage="Este pacote ainda não tem exercícios."
        items={item.exercises.map(({ exercise, attemptsCount, lastAttemptAt, locked }) => ({
          id: exercise.id,
          title: exercise.title,
          types: questionTypes(exercise.questions),
          questionCount: exercise.questions.length,
          subjects: exercise.subjects,
          skills: exercise.skills,
          hoursLabel: exercise.estimatedHours ? formatHours(exercise.estimatedHours) : null,
          attemptsCount,
          lastAttemptLabel: lastAttemptAt ? formatDate(lastAttemptAt) : null,
          locked,
        }))}
      />
    </>
  );
}

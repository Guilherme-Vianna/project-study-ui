import { Panel } from "@/components/ui/panel";
import { ButtonLink } from "@/components/ui/button-link";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoadError } from "@/components/app/load-error";
import { PageHeader } from "@/components/app/page-header";
import { PageLoading } from "@/components/app/page-loading";
import { DeletePackageButton } from "@/features/packages/components/delete-package-button";
import { PackageNotFound } from "@/features/packages/components/package-not-found";
import { PackageReleasePanel } from "@/features/packages/components/package-release-panel";
import { Alert } from "@/components/ui/alert";
import { PencilIcon } from "@/components/ui/icons";
import { AppError } from "@/server/errors";
import { listMyStudents } from "@/features/enrollments/server/service";
import { personName } from "@/lib/people";
import { getPackage } from "@/features/packages/server/service";
import { reviewsHref } from "@/features/attempts/model";
import { PACKAGES_PATH } from "@/lib/routes";
import { requireTeacherAccount } from "@/features/account/server/guards";
import { ExerciseSummaryList } from "@/features/exercises/components/exercise-summary-list";
import { formatDate } from "@/lib/dates";
import { exerciseCountLabel } from "@/features/packages/model";

export const metadata: Metadata = {
  title: "Pacote de exercícios",
};

export default function PackagePage({ params, searchParams }: PageProps<"/pacotes/[id]">) {
  return (
    <Suspense fallback={<PageLoading label="Carregando pacote…" />}>
      <PackageDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function PackageDetail({ params, searchParams }: Pick<PageProps<"/pacotes/[id]">, "params" | "searchParams">) {
  const [account, { id }, query] = await Promise.all([requireTeacherAccount(), params, searchParams]);
  const href = `${PACKAGES_PATH}/${encodeURIComponent(id)}`;
  if (!account) return <LoadError retryHref={href} />;
  let data;
  try {
    data = await Promise.all([getPackage(id), listMyStudents()]);
  } catch (error) {
    if (error instanceof AppError && (error.status === 404 || error.status === 422)) return <PackageNotFound />;
    return <LoadError retryHref={href} />;
  }
  const [item, students] = data;
  const releasedAt = new Map(item.releases.map((release) => [release.studentId, release.releasedAt]));
  const releaseStudents = students.map((student) => {
    const released = releasedAt.get(student.id);
    return { id: student.id, name: personName(student) || "Aluno sem nome", releasedLabel: released ? formatDate(released) : null };
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={{ href: PACKAGES_PATH, label: "Pacotes" }}
        eyebrow={exerciseCountLabel(item.exercises.length)}
        title={item.title}
        description={item.description ?? undefined}
        actions={
          <ButtonLink
            href={`${href}/editar`}
            variant="secondary"
          >
            <PencilIcon /> Editar pacote
          </ButtonLink>
        }
      />
      {query.salvo === "criado" && <Alert tone="success">Pacote criado. Agora libere para os alunos que devem responder.</Alert>}
      {query.salvo === "editado" && <Alert tone="success">Alterações salvas.</Alert>}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Panel
          title="Exercícios"
          action={
            <Link href={reviewsHref({ status: "all", packageId: item.id })} className="text-sm font-medium text-primary underline-offset-4 hover:underline">
              Ver respostas deste pacote
            </Link>
          }
        >
          {item.exercises.length === 0 ? (
            <p className="text-sm text-muted">Este pacote está vazio. Edite para adicionar exercícios.</p>
          ) : (
            <ExerciseSummaryList exercises={item.exercises} />
          )}
        </Panel>

        <div className="flex flex-col gap-6 xl:sticky xl:top-6">
          <Panel title="Quem pode ver">
            <PackageReleasePanel packageId={item.id} packageTitle={item.title} students={releaseStudents} />
          </Panel>
          <DeletePackageButton packageId={item.id} title={item.title} />
        </div>
      </div>
    </div>
  );
}

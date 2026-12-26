"use client";

import { SelectField } from "@/components/ui/select-field";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Spinner } from "@/components/ui/spinner";
import { reviewsHref, type StatusFilter } from "@/features/attempts/model";

const statuses: { value: StatusFilter; label: string }[] = [
  { value: "pending", label: "Aguardando correção" },
  { value: "approved", label: "Aprovadas" },
  { value: "rejected", label: "Rejeitadas" },
  { value: "all", label: "Todas" },
];

type ReviewFiltersProps = {
  status: StatusFilter;
  studentId: string;
  exerciseId: string;
  students: { id: string; name: string }[];
  exercises: { id: string; title: string }[];
};

export function ReviewFilters({ status, studentId, exerciseId, students, exercises }: ReviewFiltersProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function go(next: { status?: StatusFilter; studentId?: string; exerciseId?: string }) {
    startTransition(() => {
      router.push(
        reviewsHref({
          status: next.status ?? status,
          studentId: (next.studentId ?? studentId) || undefined,
          exerciseId: (next.exerciseId ?? exerciseId) || undefined,
        }),
      );
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <nav aria-label="Situação da correção" className="flex max-w-full gap-0.5 self-start overflow-x-auto rounded-full bg-fill p-1">
        {statuses.map((option) => {
          const active = option.value === status;
          return (
            <Link
              key={option.value}
              href={reviewsHref({ status: option.value, studentId: studentId || undefined, exerciseId: exerciseId || undefined })}
              aria-current={active ? "page" : undefined}
              className={`inline-flex h-9 shrink-0 items-center rounded-full px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary ${
                active ? "bg-raised text-ink shadow-card" : "text-muted hover:text-ink"
              }`}
            >
              {option.label}
            </Link>
          );
        })}
      </nav>
      <div className="grid grid-cols-2 items-end gap-3 sm:flex">
        <SelectField label="Aluno" value={studentId} disabled={pending} onChange={(event) => go({ studentId: event.target.value })} className="sm:w-64">
          <option value="">Todos os alunos</option>
          {students.map((student) => (
            <option key={student.id} value={student.id}>
              {student.name}
            </option>
          ))}
        </SelectField>
        <SelectField label="Exercício" value={exerciseId} disabled={pending} onChange={(event) => go({ exerciseId: event.target.value })} className="sm:w-80">
          <option value="">Todos os exercícios</option>
          {exercises.map((exercise) => (
            <option key={exercise.id} value={exercise.id}>
              {exercise.title}
            </option>
          ))}
        </SelectField>
        {pending && (
          <span role="status" className="inline-flex items-center gap-2 text-sm text-muted">
            <Spinner /> Filtrando…
          </span>
        )}
      </div>
    </div>
  );
}

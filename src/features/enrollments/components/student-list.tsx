"use client";

import { StatusText } from "@/components/ui/status-text";
import { SelectField } from "@/components/ui/select-field";
import { SearchField } from "@/components/ui/search-field";
import { FilterToggle } from "@/components/ui/filter-toggle";
import { EmptyState } from "@/components/ui/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { IconButton } from "@/components/ui/icon-button";
import { TrashIcon } from "@/components/ui/icons";
import { LinkRow, RowList } from "@/components/ui/row-list";
import { Button } from "@/components/ui/button";
import { useDeferredValue, useState } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { STUDENTS_PATH } from "@/lib/routes";
import { removeStudentAction } from "@/features/enrollments/actions";
import { filterStudents, type StudentFilter, type StudentItem, type StudentSort } from "@/features/enrollments/student-filters";

const filters: { value: StudentFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "incomplete", label: "Perfil incompleto" },
];

export function StudentList({ students }: { students: StudentItem[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<StudentFilter>("all");
  const [sort, setSort] = useState<StudentSort>("name-asc");
  const deferredQuery = useDeferredValue(query);
  const visible = filterStudents(students, { query: deferredQuery, filter, sort });
  const filtering = Boolean(query.trim()) || filter !== "all";

  function clearFilters() {
    setQuery("");
    setFilter("all");
  }

  if (students.length === 0) {
    return (
      <EmptyState title="Você ainda não tem alunos">Gere um link de convite e envie para seus alunos. Quem aceitar aparece aqui.</EmptyState>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <SearchField label="Buscar aluno" value={query} onChange={setQuery} placeholder="Nome ou celular" />
        <SelectField label="Ordenar" value={sort} onChange={(event) => setSort(event.target.value as StudentSort)} className="max-sm:hidden sm:w-48 sm:shrink-0">
          <option value="name-asc">Nome (A–Z)</option>
          <option value="name-desc">Nome (Z–A)</option>
        </SelectField>
      </div>

      <FilterToggle label="Filtrar alunos" options={filters} value={filter} onChange={setFilter} />

      <p aria-live="polite" className="text-sm text-muted">
        {filtering ? `Mostrando ${visible.length} de ${students.length} alunos` : `${students.length} ${students.length === 1 ? "aluno" : "alunos"}`}
      </p>

      {visible.length === 0 ? (
        <EmptyState
          title="Nenhum aluno encontrado"
          action={
            <Button variant="secondary" onClick={clearFilters}>
              Limpar filtros
            </Button>
          }
        >
          Tente outro nome ou limpe os filtros.
        </EmptyState>
      ) : (
        <RowList label="Seus alunos">
          {visible.map((student) => (
            <LinkRow
              key={student.id}
              href={`${STUDENTS_PATH}/${student.id}`}
              leading={<Avatar name={student.name} />}
              title={student.name}
              meta={[student.phone, !student.complete && "Perfil incompleto"].filter(Boolean).join(" · ")}
              trailing={student.plan ? <StatusText tone="info">{student.plan}</StatusText> : <StatusText tone="warning">Sem plano</StatusText>}
              actions={
                <ConfirmDialog
                  title={`Remover ${student.name} dos seus alunos?`}
                  description={
                    <>
                      {student.name} deixa de ver seus planos de estudo e o plano ativo é encerrado. A conta não é apagada e você pode convidar de novo
                      depois.
                    </>
                  }
                  confirmLabel="Remover aluno"
                  pendingLabel="Removendo…"
                  onConfirm={() => removeStudentAction(student.id)}
                  trigger={(open) => (
                    <IconButton label={`Remover ${student.name}`} onClick={open}>
                      <TrashIcon />
                    </IconButton>
                  )}
                />
              }
            />
          ))}
        </RowList>
      )}
    </div>
  );
}

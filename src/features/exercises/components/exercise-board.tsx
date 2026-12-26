"use client";

import { SelectField } from "@/components/ui/select-field";
import { SearchField } from "@/components/ui/search-field";
import { LinkRow, RowList } from "@/components/ui/row-list";
import { StatusText } from "@/components/ui/status-text";
import { FilterToggle } from "@/components/ui/filter-toggle";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { useDeferredValue, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { TrashIcon } from "@/components/ui/icons";
import { EXERCISES_PATH } from "@/lib/routes";
import { deleteExerciseAction } from "@/features/exercises/actions";
import { EXERCISE_TYPE_LABELS, exerciseKindLabel, questionCountLabel } from "@/features/exercises/model";
import { filterExercises, NO_SUBJECT, type ExerciseItem, type ExerciseSort, type TypeFilter } from "@/features/exercises/exercise-filters";

const typeFilters: { value: TypeFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "multiple_choice", label: EXERCISE_TYPE_LABELS.multiple_choice },
  { value: "open_answer", label: EXERCISE_TYPE_LABELS.open_answer },
];

export function ExerciseBoard({ exercises, subjects }: { exercises: ExerciseItem[]; subjects: { id: string; name: string }[] }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<TypeFilter>("all");
  const [subjectId, setSubjectId] = useState("");
  const [sort, setSort] = useState<ExerciseSort>("recent");
  const [notice, setNotice] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query);
  const visible = filterExercises(exercises, { query: deferredQuery, type, subjectId, sort });
  const filtering = Boolean(query.trim()) || type !== "all" || Boolean(subjectId);

  function clearFilters() {
    setQuery("");
    setType("all");
    setSubjectId("");
  }

  if (exercises.length === 0) {
    return (
      <EmptyState title="Crie seu primeiro exercício">
        Exercícios podem ser de múltipla escolha ou de resposta aberta, com imagens e vários assuntos.
      </EmptyState>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {notice && <Alert tone="success">{notice}</Alert>}
      <div className="grid grid-cols-2 items-end gap-3 *:first:col-span-2 md:flex">
        <SearchField label="Buscar exercício" value={query} onChange={setQuery} placeholder="Título ou enunciado" />
        <SelectField label="Assunto" value={subjectId} onChange={(event) => setSubjectId(event.target.value)} className="md:w-56 md:shrink-0">
          <option value="">Todos os assuntos</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
          <option value={NO_SUBJECT}>Sem assunto</option>
        </SelectField>
        <SelectField label="Ordenar" value={sort} onChange={(event) => setSort(event.target.value as ExerciseSort)} className="md:w-44 md:shrink-0">
          <option value="recent">Mais recentes</option>
          <option value="title">Título (A–Z)</option>
        </SelectField>
      </div>

      <FilterToggle label="Filtrar por tipo" options={typeFilters} value={type} onChange={setType} />

      <p aria-live="polite" className="text-sm text-muted">
        {filtering
          ? `Mostrando ${visible.length} de ${exercises.length} exercícios`
          : `${exercises.length} ${exercises.length === 1 ? "exercício" : "exercícios"}`}
      </p>

      {visible.length === 0 ? (
        <EmptyState
          title="Nenhum exercício encontrado"
          action={
            <Button variant="secondary" onClick={clearFilters}>
              Limpar filtros
            </Button>
          }
        />
      ) : (
        <RowList label="Exercícios">
          {visible.map((exercise) => (
            <LinkRow
              key={exercise.id}
              href={`${EXERCISES_PATH}/${exercise.id}`}
              title={exercise.title}
              description={exercise.statementPreview}
              meta={[
                exerciseKindLabel(exercise.types),
                exercise.questionCount > 1 && questionCountLabel(exercise.questionCount),
                exercise.hoursLabel,
                exercise.imageCount > 0 && `${exercise.imageCount} ${exercise.imageCount === 1 ? "imagem" : "imagens"}`,
                exercise.skills.map((skill) => skill.name).join(", "),
              ]
                .filter(Boolean)
                .join(" · ")}
              trailing={
                exercise.subjects.length ? (
                  exercise.subjects.slice(0, 2).map((subject) => (
                    <StatusText key={subject.id} tone="info">
                      {subject.name}
                    </StatusText>
                  ))
                ) : (
                  <StatusText tone="neutral">Sem assunto</StatusText>
                )
              }
              actions={
                <ConfirmDialog
                    title={`Excluir “${exercise.title}”?`}
                    description="O exercício sai da sua lista, dos planos, pacotes, simulados e trilhas. Exercícios que alunos já responderam não podem ser excluídos."
                    confirmLabel="Excluir exercício"
                    pendingLabel="Excluindo…"
                    onConfirm={async () => {
                      const result = await deleteExerciseAction(exercise.id);
                      if (result.ok) setNotice(`Exercício “${exercise.title}” excluído.`);
                      return result;
                    }}
                    trigger={(open) => (
                      <IconButton
                        label={`Excluir ${exercise.title}`}
                        onClick={open}
                      
                      >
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

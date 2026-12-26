"use client";

import { StatusText } from "@/components/ui/status-text";
import { SelectField } from "@/components/ui/select-field";
import { SearchField } from "@/components/ui/search-field";
import { LinkRow, RowList } from "@/components/ui/row-list";
import { FilterToggle } from "@/components/ui/filter-toggle";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { useDeferredValue, useState } from "react";
import { PRACTICE_PATH } from "@/lib/routes";
import { EXERCISE_TYPE_LABELS, exerciseKindLabel, questionCountLabel } from "@/features/exercises/model";
import { filterPractice, type PracticeItem, type PracticeStatus, type PracticeType } from "@/features/attempts/practice-filters";

const typeOptions: { value: PracticeType; label: string }[] = [
  { value: "all", label: "Todos os tipos" },
  { value: "multiple_choice", label: EXERCISE_TYPE_LABELS.multiple_choice },
  { value: "open_answer", label: EXERCISE_TYPE_LABELS.open_answer },
];

const statusOptions: { value: PracticeStatus; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "todo", label: "Para fazer" },
  { value: "done", label: "Já respondidos" },
];

export function PracticeList({
  items,
  subjects,
  basePath = PRACTICE_PATH,
  emptyMessage = "Seu professor ainda não criou exercícios com os assuntos do seu plano. Eles aparecem aqui assim que forem criados.",
}: {
  items: PracticeItem[];
  subjects: { id: string; name: string }[];
  basePath?: string;
  emptyMessage?: string;
}) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<PracticeType>("all");
  const [status, setStatus] = useState<PracticeStatus>("all");
  const [subjectId, setSubjectId] = useState("");
  const deferredQuery = useDeferredValue(query);
  const visible = filterPractice(items, { query: deferredQuery, type, subjectId, status });
  const filtering = Boolean(query.trim()) || type !== "all" || status !== "all" || Boolean(subjectId);

  if (items.length === 0) {
    return (
      <EmptyState title="Ainda não há exercícios">{emptyMessage}</EmptyState>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 items-end gap-3 *:first:col-span-2 md:flex">
        <SearchField label="Buscar exercício" value={query} onChange={setQuery} placeholder="Título" />
        <SelectField label="Assunto" value={subjectId} onChange={(event) => setSubjectId(event.target.value)} className="md:w-52 md:shrink-0">
          <option value="">Todos os assuntos</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </SelectField>
        <SelectField label="Tipo" value={type} onChange={(event) => setType(event.target.value as PracticeType)} className="md:w-48 md:shrink-0">
          {typeOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </SelectField>
      </div>

      <FilterToggle label="Filtrar por situação" options={statusOptions} value={status} onChange={setStatus} />

      <p aria-live="polite" className="text-sm text-muted">
        {filtering ? `Mostrando ${visible.length} de ${items.length} exercícios` : `${items.length} ${items.length === 1 ? "exercício" : "exercícios"}`}
      </p>

      {visible.length === 0 ? (
        <EmptyState
          title="Nenhum exercício encontrado"
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQuery("");
                setType("all");
                setStatus("all");
                setSubjectId("");
              }}
            >
              Limpar filtros
            </Button>
          }
        />
      ) : (
        <RowList label="Exercícios">
          {visible.map((item) => (
            <LinkRow
              key={item.id}
              href={`${basePath}/${item.id}`}
              title={item.title}
              meta={[
                exerciseKindLabel(item.types),
                item.questionCount > 1 && questionCountLabel(item.questionCount),
                item.hoursLabel,
                item.subjects.map((subject) => subject.name).join(", "),
                item.skills.map((skill) => skill.name).join(", "),
                item.lastAttemptLabel && `Última resposta em ${item.lastAttemptLabel}`,
              ]
                .filter(Boolean)
                .join(" · ")}
              trailing={
                item.locked ? (
                  <StatusText tone="success">Respondido</StatusText>
                ) : item.attemptsCount > 0 ? (
                  <StatusText tone="neutral">
                    {item.attemptsCount} {item.attemptsCount === 1 ? "resposta" : "respostas"}
                  </StatusText>
                ) : (
                  <StatusText tone="info">Para fazer</StatusText>
                )
              }
            />
          ))}
        </RowList>
      )}
    </div>
  );
}

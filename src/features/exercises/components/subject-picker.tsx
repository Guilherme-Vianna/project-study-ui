"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { CheckRow } from "@/components/ui/check-row";
import { SearchField } from "@/components/ui/search-field";
import { normalize } from "@/lib/text";
import { SUBJECTS_PATH } from "@/lib/routes";
import { LIMITS } from "@/features/exercises/model";

type SubjectPickerProps = {
  subjects: { id: string; name: string }[];
  selected: string[];
  error?: string;
  disabled?: boolean;
  onChange: (ids: string[]) => void;
};

export function SubjectPicker({ subjects, selected, error, disabled = false, onChange }: SubjectPickerProps) {
  const statusId = useId();
  const [query, setQuery] = useState("");
  const term = normalize(query);
  const visible = subjects.filter((subject) => !term || normalize(subject.name).includes(term));
  const full = selected.length >= LIMITS.subjects;

  function toggle(id: string) {
    onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);
  }

  if (subjects.length === 0) {
    return (
      <p className="text-sm text-muted">
        Você ainda não tem assuntos.{" "}
        <Link href={SUBJECTS_PATH} className="font-medium text-primary underline-offset-4 hover:underline">
          Cadastre assuntos
        </Link>{" "}
        para organizar seus exercícios.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {subjects.length > 12 && <SearchField label="Filtrar assuntos" value={query} onChange={setQuery} className="sm:max-w-xs" />}
      <div role="group" aria-label="Assuntos do exercício" aria-describedby={statusId} className="grid gap-x-4 sm:grid-cols-2">
        {visible.map((subject) => {
          const active = selected.includes(subject.id);
          return (
            <CheckRow key={subject.id} checked={active} disabled={disabled || (!active && full)} onChange={() => toggle(subject.id)}>
              {subject.name}
            </CheckRow>
          );
        })}
        {visible.length === 0 && <p className="text-sm text-muted">Nenhum assunto com “{query}”.</p>}
      </div>
      <p className={`text-sm ${error ? "text-danger" : "text-muted"}`} id={statusId}>
        {error ?? (selected.length ? `${selected.length} selecionado${selected.length > 1 ? "s" : ""}` : "Escolha um ou mais assuntos.")}
      </p>
    </div>
  );
}

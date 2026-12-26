"use client";

import Autocomplete from "@mui/material/Autocomplete";
import MuiTextField from "@mui/material/TextField";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { OrderControls } from "@/components/ui/order-controls";
import { SortableList } from "@/components/ui/sortable-list";
import { EXERCISES_PATH } from "@/lib/routes";
import { normalize } from "@/lib/text";
import { exerciseKindLabel, questionCountLabel, type ExerciseListOption } from "../model";

type ExerciseListFieldProps = {
  exercises: ExerciseListOption[];
  selected: string[];
  max: number;
  error?: string;
  disabled?: boolean;
  onChange: (ids: string[]) => void;
  /** Creates an exercise without leaving the page; without it, the field links to the exercise page. */
  onCreate?: () => void;
};

function details({ types, questionCount, subjects }: ExerciseListOption) {
  return [exerciseKindLabel(types), questionCountLabel(questionCount), subjects.map(({ name }) => name).join(", ")].filter(Boolean).join(" · ");
}

export function ExerciseListField({ exercises, selected, max, error, disabled = false, onChange, onCreate }: ExerciseListFieldProps) {
  const [query, setQuery] = useState("");
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  const chosen = selected.flatMap((id) => {
    const exercise = byId.get(id);
    return exercise ? [{ ...exercise, key: id, name: exercise.title }] : [];
  });
  const available = exercises.filter(({ id }) => !selected.includes(id));

  function move(from: number, to: number) {
    const ids = chosen.map(({ id }) => id);
    ids.splice(to, 0, ...ids.splice(from, 1));
    onChange(ids);
  }

  return (
    <div className="flex flex-col gap-4">
      {chosen.length > 0 && (
        <SortableList label="Exercícios escolhidos" items={chosen} disabled={disabled} onMove={move}>
          {(exercise, index, controls) => (
            <div className="flex items-center gap-2 py-2">
              {controls.handle}
              <span aria-hidden="true" className="w-6 shrink-0 text-right text-muted tabular-nums">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-ink">{exercise.title}</p>
                <p className="text-sm text-muted">{details(exercise)}</p>
              </div>
              <OrderControls
                name={`“${exercise.title}”`}
                index={index}
                total={chosen.length}
                disabled={disabled}
                removeLabel={`Tirar “${exercise.title}”`}
                onMove={controls.move}
                onRemove={() => onChange(selected.filter((id) => id !== exercise.id))}
              />
            </div>
          )}
        </SortableList>
      )}
      {exercises.length > 0 ? (
        <Autocomplete
          options={available}
          value={null}
          inputValue={query}
          disabled={disabled || chosen.length >= max}
          disableCloseOnSelect
          onChange={(_, exercise) => {
            if (!exercise) return;
            onChange([...selected, exercise.id]);
            setQuery("");
          }}
          onInputChange={(_, value, reason) => {
            if (reason === "input" || reason === "clear" || reason === "blur") setQuery(value);
          }}
          getOptionLabel={(exercise) => exercise.title}
          getOptionKey={(exercise) => exercise.id}
          filterOptions={(options) => {
            const term = normalize(query);
            return options.filter(({ title, subjects }) => !term || [title, ...subjects.map(({ name }) => name)].some((text) => normalize(text).includes(term)));
          }}
          noOptionsText={query.trim() ? `Nenhum exercício com “${query.trim()}”.` : "Todos os seus exercícios já foram escolhidos."}
          openText="Abrir lista"
          closeText="Fechar lista"
          clearText="Limpar"
          renderOption={({ key, ...props }, exercise) => (
            <li key={key} {...props}>
              <div>
                <p className="text-ink">{exercise.title}</p>
                <p className="text-sm text-muted">{details(exercise)}</p>
              </div>
            </li>
          )}
          renderInput={(params) => (
            <MuiTextField
              {...params}
              size="small"
              label="Adicionar exercícios"
              placeholder="Buscar pelo título ou assunto"
              error={Boolean(error)}
              helperText={error ?? "Entram no fim da lista, na ordem em que você escolher."}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.preventDefault();
              }}
            />
          )}
        />
      ) : (
        <p data-error={error ? "true" : undefined} tabIndex={-1} className={`text-sm outline-none ${error ? "text-danger" : "text-muted"}`}>
          Você ainda não tem exercícios.{" "}
          {!onCreate && (
            <Link href={`${EXERCISES_PATH}/novo`} className="font-medium text-primary underline-offset-4 hover:underline">
              Criar exercício
            </Link>
          )}
        </p>
      )}
      {onCreate && (
        <Button variant="link" className="self-start" disabled={disabled} onClick={onCreate}>
          Criar exercício
        </Button>
      )}
    </div>
  );
}

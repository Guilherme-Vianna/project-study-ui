"use client";

import { SelectField } from "@/components/ui/select-field";
import { SearchField } from "@/components/ui/search-field";
import { RowList } from "@/components/ui/row-list";
import { IconButton } from "@/components/ui/icon-button";
import { EmptyState } from "@/components/ui/empty-state";
import { useDeferredValue, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PencilIcon, PlusIcon, TrashIcon } from "@/components/ui/icons";
import { deleteSubjectAction } from "@/features/subjects/actions";
import { SUBJECT_SUGGESTIONS } from "@/features/subjects/validation";
import { filterSubjects, type SubjectItem, type SubjectSort } from "@/features/subjects/subject-filters";
import { SubjectFormDialog, type SubjectDraft } from "./subject-form-dialog";

export function SubjectBoard({ subjects }: { subjects: SubjectItem[] }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SubjectSort>("name-asc");
  const [draft, setDraft] = useState<SubjectDraft | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query);
  const visible = filterSubjects(subjects, { query: deferredQuery, sort });
  const names = subjects.map((subject) => subject.name);
  const suggestions = SUBJECT_SUGGESTIONS.filter(
    (suggestion) => !names.some((name) => name.toLowerCase() === suggestion.toLowerCase()),
  );

  function openCreate(name = "") {
    setNotice(null);
    setDraft({ id: null, name, description: "" });
  }

  function handleSaved({ name }: { name: string }, created: boolean) {
    setDraft(null);
    setNotice(created ? `Assunto “${name}” criado.` : `Assunto “${name}” atualizado.`);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        {subjects.length > 0 && (
          <>
            <SearchField label="Buscar assunto" value={query} onChange={setQuery} />
            <SelectField label="Ordenar" value={sort} onChange={(event) => setSort(event.target.value as SubjectSort)} className="sm:w-48 sm:shrink-0">
              <option value="name-asc">Nome (A–Z)</option>
              <option value="recent">Mais recentes</option>
            </SelectField>
          </>
        )}
        <Button className="shrink-0 sm:ml-auto sm:w-auto" icon={<PlusIcon />} onClick={() => openCreate()}>
          Novo assunto
        </Button>
      </div>

      {notice && <Alert tone="success">{notice}</Alert>}

      {subjects.length === 0 ? (
        <EmptyState title="Cadastre seu primeiro assunto">
          <p>Assuntos organizam exercícios e planos de estudo. Comece por um destes ou crie o seu:</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {suggestions.map((suggestion) => (
              <li key={suggestion}>
                <Button
                  onClick={() => openCreate(suggestion)}
                  variant="secondary"
                >
                  <PlusIcon className="size-4" />
                  {suggestion}
                </Button>
              </li>
            ))}
          </ul>
        </EmptyState>
      ) : (
        <>
          <p aria-live="polite" className="-mt-2 text-sm text-muted">
            {query.trim()
              ? `Mostrando ${visible.length} de ${subjects.length} assuntos`
              : `${subjects.length} ${subjects.length === 1 ? "assunto" : "assuntos"}`}
          </p>
          {visible.length === 0 ? (
            <EmptyState title={`Nenhum assunto encontrado para “${query.trim()}”`}>
              <div className="flex flex-wrap gap-3">
                <Button variant="secondary" onClick={() => setQuery("")}>
                  Limpar busca
                </Button>
                <Button block={false} icon={<PlusIcon />} onClick={() => openCreate(query.trim())}>
                  Criar “{query.trim()}”
                </Button>
              </div>
            </EmptyState>
          ) : (
            <RowList>
              {visible.map((subject) => (
                <li key={subject.id} className="flex items-start gap-2 py-3 pr-2 pl-4">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-ink">{subject.name}</h3>
                    {subject.description && <p className="line-clamp-2 text-sm text-ink">{subject.description}</p>}
                    <p className="text-sm text-muted">Criado em {subject.createdLabel}</p>
                  </div>
                  <div className="flex shrink-0">
                      <IconButton
                        label={`Editar ${subject.name}`}
                        onClick={() => {
                          setNotice(null);
                          setDraft({ id: subject.id, name: subject.name, description: subject.description ?? "" });
                        }}
                      >
                        <PencilIcon />
                      </IconButton>
                      <ConfirmDialog
                        title={`Excluir “${subject.name}”?`}
                        description="O assunto sai dos exercícios que o usam. Isso não pode ser desfeito."
                        confirmLabel="Excluir assunto"
                        pendingLabel="Excluindo…"
                        onConfirm={async () => {
                          const result = await deleteSubjectAction(subject.id);
                          if (result.ok) setNotice(`Assunto “${subject.name}” excluído.`);
                          return result;
                        }}
                        trigger={(open) => (
                          <IconButton label={`Excluir ${subject.name}`} onClick={open}>
                            <TrashIcon />
                          </IconButton>
                        )}
                      />
                  </div>
                </li>
              ))}
            </RowList>
          )}
        </>
      )}

      <SubjectFormDialog draft={draft} existingNames={names} onClose={() => setDraft(null)} onSaved={handleSaved} />
    </div>
  );
}

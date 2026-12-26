"use client";

import { CheckRow } from "@/components/ui/check-row";
import { SearchField } from "@/components/ui/search-field";
import { ButtonLink } from "@/components/ui/button-link";
import { useState, useTransition } from "react";
import { normalize } from "@/lib/text";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Modal } from "@/components/ui/modal";
import { STUDENTS_PATH } from "@/lib/routes";
import { releasePackageAction, revokePackageAction } from "@/features/packages/actions";

export type ReleaseStudent = { id: string; name: string; releasedLabel: string | null };

type PackageReleasePanelProps = { packageId: string; packageTitle: string; students: ReleaseStudent[] };

export function PackageReleasePanel({ packageId, packageTitle, students }: PackageReleasePanelProps) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const released = students.filter((student) => student.releasedLabel);
  const blocked = students.filter((student) => !student.releasedLabel);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        Por padrão o pacote fica escondido. Só os alunos que você liberar conseguem ver e responder os exercícios.
      </p>
      {notice && <Alert tone="success">{notice}</Alert>}

      {students.length === 0 ? (
        <ButtonLink
          href={STUDENTS_PATH}
          variant="secondary" className="self-start"
        >
          Convidar alunos
        </ButtonLink>
      ) : (
        <Button
          block={false}
          disabled={blocked.length === 0}
          onClick={() => {
            setNotice(null);
            setOpen(true);
          }}
        >
          {blocked.length === 0 ? "Liberado para todos os alunos" : "Liberar para alunos"}
        </Button>
      )}

      {released.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-ink">
            Liberado para {released.length} {released.length === 1 ? "aluno" : "alunos"}
          </p>
          <ul className="flex flex-col divide-y divide-border">
            {released.map((student) => (
              <li key={student.id} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{student.name}</p>
                  <p className="text-sm text-muted">Liberado em {student.releasedLabel}</p>
                </div>
                <ConfirmDialog
                  title="Bloquear pacote?"
                  description={`${student.name} deixa de ver “${packageTitle}”. As respostas já enviadas continuam guardadas e você pode liberar de novo depois.`}
                  confirmLabel="Bloquear"
                  pendingLabel="Bloqueando…"
                  onConfirm={() => revokePackageAction(packageId, student.id)}
                  trigger={(show) => (
                    <Button
                      onClick={show}
                      variant="dangerLink" className="shrink-0"
                    >
                      Bloquear
                    </Button>
                  )}
                />
              </li>
            ))}
          </ul>
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        size="xl"
        title="Liberar pacote"
        description={`Escolha quem vai poder ver “${packageTitle}”.`}
      >
        {open && (
          <ReleasePicker
            packageId={packageId}
            students={blocked}
            onCancel={() => setOpen(false)}
            onDone={(message) => {
              setOpen(false);
              setNotice(message);
            }}
          />
        )}
      </Modal>
    </div>
  );
}

function ReleasePicker({
  packageId,
  students,
  onCancel,
  onDone,
}: {
  packageId: string;
  students: ReleaseStudent[];
  onCancel: () => void;
  onDone: (message: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const term = normalize(query);
  const visible = students
    .filter((student) => !term || normalize(student.name).includes(term))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const allSelected = visible.length > 0 && visible.every((student) => selected.includes(student.id));

  function toggle(id: string) {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  function toggleAll() {
    const ids = visible.map((student) => student.id);
    setSelected((current) => (allSelected ? current.filter((id) => !ids.includes(id)) : [...new Set([...current, ...ids])]));
  }

  function release() {
    setError(null);
    startTransition(async () => {
      const result = await releasePackageAction(packageId, selected);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const first = students.find((student) => student.id === selected[0])?.name;
      onDone(selected.length === 1 ? `Pacote liberado para ${first}.` : `Pacote liberado para ${selected.length} alunos.`);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchField label="Buscar aluno" value={query} onChange={setQuery} autoFocus />
        {visible.length > 1 && (
          <Button
            onClick={toggleAll}
            disabled={pending}
            variant="link"
            className="shrink-0"
          >
            {allSelected ? "Desmarcar todos" : "Selecionar todos"}
          </Button>
        )}
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      {visible.length === 0 ? (
        <p className="py-4 text-sm text-muted">Nenhum aluno com “{query}”.</p>
      ) : (
        <ul className="flex max-h-[50vh] flex-col divide-y divide-border overflow-y-auto border-y border-border">
          {visible.map((student) => {
            const checked = selected.includes(student.id);
            return (
              <li key={student.id}>
                <CheckRow checked={checked} disabled={pending} onChange={() => toggle(student.id)}>
                  {student.name}
                </CheckRow>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" disabled={pending} onClick={onCancel}>
          Cancelar
        </Button>
        <Button block={false} disabled={selected.length === 0} loading={pending} loadingLabel="Liberando…" onClick={release}>
          {selected.length > 1 ? `Liberar para ${selected.length} alunos` : "Liberar"}
        </Button>
      </div>
    </div>
  );
}

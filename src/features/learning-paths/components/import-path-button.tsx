"use client";

import { useRef, useState, useTransition } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ImportIcon } from "@/components/ui/icons";
import { Modal } from "@/components/ui/modal";
import { importLearningPathAction } from "../actions";
import { PATH_FILE_BYTES, PATH_FILE_TOO_LARGE } from "../model";

export function ImportPathButton() {
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function importFile(file: File) {
    if (file.size > PATH_FILE_BYTES) {
      setError(PATH_FILE_TOO_LARGE);
      return;
    }
    setError(null);
    const data = new FormData();
    data.set("file", file);
    startTransition(async () => {
      const result = await importLearningPathAction(data);
      if (result) setError(result.error);
    });
  }

  return (
    <>
      <Button
        variant="secondary"
        icon={<ImportIcon className="size-4" />}
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        Importar
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        locked={pending}
        title="Importar trilha"
        description="Escolha um arquivo JSON exportado de uma trilha. Ela entra como uma trilha nova, e os assuntos, exercícios e simulados que você ainda não tem são criados junto. Imagens e habilidades dos exercícios não vêm no arquivo."
      >
        {error && <Alert tone="error">{error}</Alert>}
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          aria-label="Arquivo da trilha"
          tabIndex={-1}
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            // Lets the same file be chosen again after it is fixed.
            event.target.value = "";
            if (file) importFile(file);
          }}
        />
        <div className="flex justify-end gap-2">
          <Button variant="link" disabled={pending} onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button block={false} loading={pending} loadingLabel="Importando…" onClick={() => input.current?.click()}>
            Escolher arquivo
          </Button>
        </div>
      </Modal>
    </>
  );
}

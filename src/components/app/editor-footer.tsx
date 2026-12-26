"use client";

import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

type EditorFooterProps = {
  dirty: boolean;
  pending: boolean;
  submitLabel: string;
  discardDescription: string;
  onLeave: () => void;
  /** Where "Cancelar" goes; leave it out when the editor is inside a modal. */
  cancelHref?: string;
};

export function EditorFooter({ dirty, pending, submitLabel, discardDescription, onLeave, cancelHref }: EditorFooterProps) {
  return (
    <div
      className={`sticky z-10 flex items-center justify-end gap-2 rounded-card border border-border bg-overlay px-4 py-3 shadow-floating ${
        cancelHref ? "bottom-[calc(4.25rem+env(safe-area-inset-bottom))] lg:bottom-4" : "-bottom-2"
      }`}
    >
      {dirty ? (
        <ConfirmDialog
          title="Descartar alterações?"
          description={discardDescription}
          confirmLabel="Descartar"
          pendingLabel="Saindo…"
          onConfirm={async () => {
            onLeave();
            return { ok: true };
          }}
          trigger={(open) => (
            <Button variant="link" disabled={pending} onClick={open}>
              Cancelar
            </Button>
          )}
        />
      ) : cancelHref ? (
        <ButtonLink href={cancelHref} variant="link">
          Cancelar
        </ButtonLink>
      ) : (
        <Button variant="link" disabled={pending} onClick={onLeave}>
          Cancelar
        </Button>
      )}
      <Button type="submit" block={false} loading={pending} loadingLabel="Salvando…">
        {submitLabel}
      </Button>
    </div>
  );
}

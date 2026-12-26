"use client";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { TrashIcon } from "@/components/ui/icons";

type DeleteContentButtonProps = {
  label: string;
  title: string;
  description: string;
  action: () => Promise<{ ok: true } | { ok: false; error: string }>;
};

/** The action redirects to the list when it succeeds. */
export function DeleteContentButton({ label, title, description, action }: DeleteContentButtonProps) {
  return (
    <ConfirmDialog
      title={title}
      description={description}
      confirmLabel="Excluir"
      pendingLabel="Excluindo…"
      onConfirm={action}
      trigger={(open) => (
        <Button variant="dangerLink" icon={<TrashIcon />} onClick={open}>
          {label}
        </Button>
      )}
    />
  );
}

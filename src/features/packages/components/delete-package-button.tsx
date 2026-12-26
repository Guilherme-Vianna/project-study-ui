"use client";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { TrashIcon } from "@/components/ui/icons";
import { deletePackageAction } from "@/features/packages/actions";

export function DeletePackageButton({ packageId, title }: { packageId: string; title: string }) {
  return (
    <ConfirmDialog
      title="Excluir pacote?"
      description={`“${title}” será excluído. Os exercícios continuam na sua lista.`}
      confirmLabel="Excluir"
      pendingLabel="Excluindo…"
      onConfirm={() => deletePackageAction(packageId)}
      trigger={(show) => (
        <Button
          onClick={show}
          variant="dangerLink" className="self-start"
        >
          <TrashIcon className="size-4" /> Excluir pacote
        </Button>
      )}
    />
  );
}

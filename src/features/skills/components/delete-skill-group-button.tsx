"use client";

import { IconButton } from "@/components/ui/icon-button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { TrashIcon } from "@/components/ui/icons";
import { deleteSkillGroupAction } from "@/features/skills/actions";

export function DeleteSkillGroupButton({ groupId, name }: { groupId: string; name: string }) {
  return (
    <ConfirmDialog
      title={`Excluir “${name}”?`}
      description="O grupo, seus níveis e habilidades saem da sua lista. Grupos com habilidades em exercícios ou avaliações de alunos não podem ser excluídos."
      confirmLabel="Excluir grupo"
      pendingLabel="Excluindo…"
      onConfirm={() => deleteSkillGroupAction(groupId)}
      trigger={(open) => (
        <IconButton
          onClick={open}
          label={`Excluir ${name}`}
          
          
        >
          <TrashIcon />
        </IconButton>
      )}
    />
  );
}

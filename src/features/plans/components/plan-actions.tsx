"use client";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { TrashIcon } from "@/components/ui/icons";
import { deletePlanAction, endAssignmentAction } from "@/features/plans/actions";

export function DeletePlanButton({ planId, title }: { planId: string; title: string }) {
  return (
    <ConfirmDialog
      title={`Excluir “${title}”?`}
      description="Só planos que nunca foram atribuídos podem ser excluídos. Assuntos e exercícios continuam salvos."
      confirmLabel="Excluir plano"
      pendingLabel="Excluindo…"
      onConfirm={() => deletePlanAction(planId)}
      trigger={(open) => (
        <Button
          onClick={open}
          variant="dangerLink"
        >
          <TrashIcon />
          Excluir
        </Button>
      )}
    />
  );
}

export function EndAssignmentButton({ planId, assignmentId, studentName }: { planId: string; assignmentId: string; studentName: string }) {
  return (
    <ConfirmDialog
      title={`Encerrar o plano de ${studentName}?`}
      description="O aluno deixa de ver este plano. O progresso fica guardado no histórico, e você pode atribuir outro plano depois."
      confirmLabel="Encerrar plano"
      pendingLabel="Encerrando…"
      onConfirm={() => endAssignmentAction(planId, assignmentId)}
      trigger={(open) => (
        <Button
          onClick={open}
          aria-label={`Encerrar o plano de ${studentName}`}
          variant="dangerLink"
        >
          Encerrar
        </Button>
      )}
    />
  );
}

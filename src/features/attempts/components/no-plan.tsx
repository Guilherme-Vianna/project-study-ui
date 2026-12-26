import { EmptyState } from "@/components/ui/empty-state";

export function NoPlan() {
  return (
    <EmptyState title="Você ainda não tem um plano de estudo">
      Quando seu professor atribuir um plano, as metas da semana e os exercícios aparecem aqui. Se você ainda não tem professor, peça a ele o
      link de convite.
    </EmptyState>
  );
}

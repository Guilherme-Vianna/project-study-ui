import { NotFoundNotice } from "@/components/app/not-found-notice";
import { PLANS_PATH } from "@/lib/routes";

export function PlanNotFound() {
  return (
    <NotFoundNotice title="Plano não encontrado" href={PLANS_PATH} action="Ver planos">
      Ele pode ter sido excluído. Volte para a lista para ver seus planos.
    </NotFoundNotice>
  );
}

import { NotFoundNotice } from "@/components/app/not-found-notice";
import { MOCK_EXAMS_PATH } from "@/lib/routes";

export function MockExamNotFound() {
  return (
    <NotFoundNotice title="Simulado não encontrado" href={MOCK_EXAMS_PATH} action="Ver simulados">
      Ele pode ter sido excluído. Volte para a lista de simulados.
    </NotFoundNotice>
  );
}

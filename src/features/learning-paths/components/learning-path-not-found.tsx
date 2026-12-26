import { NotFoundNotice } from "@/components/app/not-found-notice";
import { LEARNING_PATHS_PATH } from "@/lib/routes";

export function LearningPathNotFound() {
  return (
    <NotFoundNotice title="Trilha não encontrada" href={LEARNING_PATHS_PATH} action="Ver trilhas">
      Ela pode ter sido excluída. Volte para a lista de trilhas.
    </NotFoundNotice>
  );
}

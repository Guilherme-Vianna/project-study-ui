import { NotFoundNotice } from "@/components/app/not-found-notice";
import { PACKAGES_PATH } from "@/lib/routes";

export function PackageNotFound({ href = PACKAGES_PATH, label = "Ver pacotes", message }: { href?: string; label?: string; message?: string }) {
  return (
    <NotFoundNotice title="Pacote não encontrado" href={href} action={label}>
      {message ?? "Ele pode ter sido excluído. Volte para a lista de pacotes."}
    </NotFoundNotice>
  );
}

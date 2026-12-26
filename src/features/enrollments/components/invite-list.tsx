"use client";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CopyButton } from "@/components/ui/copy-button";
import { revokeInviteAction } from "@/features/enrollments/actions";

export type InviteItem = {
  id: string;
  link: string;
  createdLabel: string;
  expiresLabel: string | null;
  inactiveReason: string | null;
};

export function InviteList({ invites }: { invites: InviteItem[] }) {
  const active = invites.filter((invite) => !invite.inactiveReason);
  const inactive = invites.filter((invite) => invite.inactiveReason);

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-sm font-medium text-ink">
        Links ativos <span className="text-muted">({active.length})</span>
      </h3>
      {active.length === 0 ? (
        <p className="text-sm text-muted">Nenhum link ativo. Gere um acima.</p>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {active.map((invite) => (
            <li key={invite.id} className="py-3">
              <p className="truncate font-mono text-sm text-ink" title={invite.link}>
                {invite.link.replace(/^https?:\/\//, "")}
              </p>
              <p className="mt-1 text-xs text-muted">
                Criado em {invite.createdLabel} · {invite.expiresLabel ? `vale até ${invite.expiresLabel}` : "sem prazo"}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <CopyButton text={invite.link} />
                <ConfirmDialog
                  title="Desativar este link?"
                  description="Ninguém mais vai conseguir usar este link. Quem já aceitou continua na sua lista de alunos."
                  confirmLabel="Desativar link"
                  pendingLabel="Desativando…"
                  onConfirm={() => revokeInviteAction(invite.id)}
                  trigger={(open) => (
                    <Button
                      onClick={open}
                      variant="dangerLink"
                    >
                      Desativar
                    </Button>
                  )}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      {inactive.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer text-sm font-medium text-muted marker:text-muted">
            Links inativos ({inactive.length})
          </summary>
          <ul className="mt-3 flex flex-col gap-2">
            {inactive.map((invite) => (
              <li key={invite.id} className="text-sm text-muted">
                <span className="font-mono">…{invite.link.slice(-10)}</span> · {invite.inactiveReason}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

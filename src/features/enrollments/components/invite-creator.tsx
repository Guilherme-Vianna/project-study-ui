"use client";

import { TextField } from "@/components/ui/text-field";
import RadioGroup from "@mui/material/RadioGroup";
import Radio from "@mui/material/Radio";
import FormControlLabel from "@mui/material/FormControlLabel";
import { useActionState, useEffect, useRef, useSyncExternalStore } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { createInviteAction, type CreateInviteState } from "@/features/enrollments/actions";
import { DEFAULT_INVITE_VALIDITY, INVITE_VALIDITY_OPTIONS } from "@/features/enrollments/validity";

function subscribeNever() {
  return () => undefined;
}

function browserCanShare() {
  return typeof navigator.share === "function";
}

const initialState: CreateInviteState = { token: null, error: null };

export function InviteCreator({ origin, invitePathPrefix }: { origin: string; invitePathPrefix: string }) {
  const [state, formAction, pending] = useActionState(createInviteAction, initialState);
  const canShare = useSyncExternalStore(subscribeNever, browserCanShare, () => false);
  const resultRef = useRef<HTMLDivElement>(null);
  const link = state.token ? `${origin}${invitePathPrefix}/${encodeURIComponent(state.token)}` : null;

  useEffect(() => {
    if (state.token) resultRef.current?.focus();
  }, [state.token]);

  return (
    <div className="flex flex-col gap-5">
      <form action={formAction} className="flex flex-col gap-4">
        <fieldset>
          <legend className="text-sm font-medium text-ink">Validade do link</legend>
          <RadioGroup row name="validity" defaultValue={DEFAULT_INVITE_VALIDITY} className="mt-1">
            {INVITE_VALIDITY_OPTIONS.map((option) => (
              <FormControlLabel key={option.value} value={option.value} disabled={pending} control={<Radio size="small" />} label={option.label} />
            ))}
          </RadioGroup>
          <p className="mt-1 text-sm text-muted">Qualquer pessoa com o link pode se tornar seu aluno enquanto ele estiver ativo.</p>
        </fieldset>
        <Button type="submit" loading={pending} loadingLabel="Gerando link…">
          Gerar link de convite
        </Button>
      </form>

      {state.error && <Alert tone="error">{state.error}</Alert>}

      {link && !pending && (
        <div
          ref={resultRef}
          tabIndex={-1}
          role="status"
          className="flex flex-col gap-3 rounded border border-success/40 bg-success-soft p-4 outline-none"
        >
          <p className="text-sm font-medium text-success-strong">Link criado! Envie para seus alunos.</p>
          <TextField
            label="Link de convite"
            readOnly
            value={link}
            onFocus={(event) => event.currentTarget.select()}
          />
          <div className="flex flex-wrap gap-2">
            <CopyButton text={link} />
            {canShare && (
              <Button
                onClick={() => navigator.share({ title: "Convite para estudar comigo", url: link }).catch(() => undefined)}
                variant="secondary"
              >
                Compartilhar
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

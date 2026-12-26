"use client";

import ButtonBase from "@mui/material/ButtonBase";
import Collapse from "@mui/material/Collapse";
import type { ReactNode } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ExpandIcon } from "@/components/ui/icons";
import { OrderControls } from "@/components/ui/order-controls";
import { StatusText } from "@/components/ui/status-text";
import { STEP_KIND_LABELS, type StepKind } from "../model";

type StepRowProps = {
  id: string;
  kind: StepKind;
  name: string;
  summary: string;
  index: number;
  total: number;
  open: boolean;
  blank: boolean;
  invalid: boolean;
  disabled: boolean;
  handle: ReactNode;
  onToggle: () => void;
  onMove: (delta: number) => void;
  onRemove: () => void;
  children: ReactNode;
};

export function StepRow({ id, kind, name, summary, index, total, open, blank, invalid, disabled, handle, onToggle, onMove, onRemove, children }: StepRowProps) {
  return (
    <div className="py-1">
      <div className="flex items-center gap-1 max-sm:flex-wrap max-sm:justify-end">
        {handle}
        <ButtonBase
          aria-expanded={open}
          aria-controls={id}
          onClick={onToggle}
          className="flex min-w-0 flex-1 items-center justify-start gap-3 rounded px-2 py-2 text-left hover:bg-canvas max-sm:basis-full"
        >
          <span aria-hidden="true" className="w-6 shrink-0 text-right text-muted tabular-nums">
            {index + 1}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold text-ink">{name}</span>
            <span className="flex flex-wrap gap-x-2 text-sm text-muted">
              {STEP_KIND_LABELS[kind]} · {summary}
              {invalid && !open && <StatusText tone="danger">Revise esta etapa</StatusText>}
            </span>
          </span>
          <ExpandIcon className={`text-muted ${open ? "rotate-180" : ""}`} />
        </ButtonBase>
        <ConfirmDialog
          title="Tirar etapa?"
          description={`O que você escreveu em “${name}” será perdido. Os exercícios e simulados continuam nas suas listas.`}
          confirmLabel="Tirar etapa"
          pendingLabel="Tirando…"
          onConfirm={async () => {
            onRemove();
            return { ok: true };
          }}
          trigger={(confirm) => (
            <OrderControls
              name={`“${name}”`}
              index={index}
              total={total}
              disabled={disabled}
              removeLabel={`Tirar “${name}” da trilha`}
              onMove={onMove}
              onRemove={blank ? onRemove : confirm}
            />
          )}
        />
      </div>
      <Collapse in={open} id={id}>
        <div className="flex flex-col gap-5 px-2 pt-4 pb-5 sm:pl-12">{children}</div>
      </Collapse>
    </div>
  );
}

"use client";

import Checkbox from "@mui/material/Checkbox";
import type { ReactNode } from "react";

type CheckRowProps = { checked: boolean; disabled?: boolean; invalid?: boolean; onChange: () => void; children: ReactNode };

export function CheckRow({ checked, disabled = false, invalid = false, onChange, children }: CheckRowProps) {
  return (
    <label
      className={`flex items-start gap-1 rounded px-2 py-1 ${disabled ? "cursor-not-allowed text-muted" : "cursor-pointer text-ink hover:bg-fill"} ${checked ? "bg-primary-soft" : ""}`}
    >
      <Checkbox
        size="small"
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        slotProps={{ input: { "data-error": invalid ? "true" : undefined } as Record<string, string | undefined> }}
      />
      <span className="min-w-0 flex-1 py-1.5">{children}</span>
    </label>
  );
}

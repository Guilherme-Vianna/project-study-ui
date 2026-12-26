"use client";

import MuiTextField from "@mui/material/TextField";
import type { Ref, TextareaHTMLAttributes } from "react";

type TextAreaFieldProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "color"> & {
  label: string;
  optional?: boolean;
  hint?: string;
  error?: string;
  maxLength: number;
  value: string;
  ref?: Ref<HTMLTextAreaElement>;
};

export function TextAreaField({ label, optional = false, hint, error, maxLength, value, className = "", rows = 4, ref, disabled, onChange, ...props }: TextAreaFieldProps) {
  return (
    <MuiTextField
      fullWidth
      multiline
      minRows={rows}
      size="small"
      className={className}
      label={optional ? `${label} (opcional)` : label}
      error={Boolean(error)}
      helperText={
        <span className="flex justify-between gap-4">
          <span>{error ?? hint}</span>
          <span className="shrink-0 tabular-nums" aria-hidden="true">
            {value.length}/{maxLength}
          </span>
        </span>
      }
      disabled={disabled}
      value={value}
      onChange={onChange as never}
      inputRef={ref}
      slotProps={{ htmlInput: props }}
    />
  );
}

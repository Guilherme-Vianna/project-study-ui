"use client";

import MuiTextField from "@mui/material/TextField";
import type { ReactNode, SelectHTMLAttributes } from "react";

type SelectFieldProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "size" | "color"> & {
  label: string;
  hint?: ReactNode;
  error?: string;
};

export function SelectField({ label, hint, error, className, value, onChange, disabled, children, ...props }: SelectFieldProps) {
  return (
    <MuiTextField
      select
      fullWidth
      size="small"
      className={className}
      label={label}
      error={Boolean(error)}
      helperText={error ?? hint}
      value={value}
      onChange={onChange as never}
      disabled={disabled}
      slotProps={{ select: { native: true }, htmlInput: props }}
    >
      {children}
    </MuiTextField>
  );
}

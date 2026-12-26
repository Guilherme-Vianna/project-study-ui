"use client";

import InputAdornment from "@mui/material/InputAdornment";
import MuiTextField from "@mui/material/TextField";
import type { InputHTMLAttributes, ReactNode, Ref } from "react";

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "color"> & {
  label: string;
  optional?: boolean;
  hint?: ReactNode;
  error?: string;
  labelAction?: ReactNode;
  trailing?: ReactNode;
  ref?: Ref<HTMLInputElement>;
};

export function TextField({ label, optional = false, hint, error, labelAction, trailing, className = "", id, ref, disabled, value, defaultValue, onChange, type, ...props }: TextFieldProps) {
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <MuiTextField
        id={id}
        fullWidth
        size="small"
        label={optional ? `${label} (opcional)` : label}
        error={Boolean(error)}
        helperText={error ?? hint}
        disabled={disabled}
        value={value}
        defaultValue={defaultValue}
        onChange={onChange as never}
        type={type}
        inputRef={ref}
        slotProps={{
          htmlInput: props,
          input: trailing ? { endAdornment: <InputAdornment position="end">{trailing}</InputAdornment> } : undefined,
        }}
      />
      {labelAction && <div className="flex justify-end text-sm">{labelAction}</div>}
    </div>
  );
}

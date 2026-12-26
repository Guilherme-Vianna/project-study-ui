"use client";

import InputAdornment from "@mui/material/InputAdornment";
import MuiTextField from "@mui/material/TextField";
import { SearchIcon } from "./icons";

type SearchFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  className?: string;
};

export function SearchField({ label, value, onChange, placeholder, autoFocus, className }: SearchFieldProps) {
  return (
    <MuiTextField
      fullWidth
      size="small"
      type="search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder ? `${label}: ${placeholder.toLowerCase()}` : label}
      autoFocus={autoFocus}
      autoComplete="off"
      className={className}
      slotProps={{
        htmlInput: { "aria-label": label },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon />
            </InputAdornment>
          ),
        },
      }}
    />
  );
}

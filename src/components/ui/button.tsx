"use client";

import MuiButton from "@mui/material/Button";
import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { Spinner } from "./spinner";

type Variant = "primary" | "secondary" | "danger" | "link" | "dangerLink";

const variants = {
  primary: { variant: "contained", color: "primary" },
  secondary: { variant: "outlined", color: "primary" },
  danger: { variant: "contained", color: "error" },
  link: { variant: "text", color: "primary" },
  dangerLink: { variant: "text", color: "error" },
} as const;

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "color"> & {
  variant?: Variant;
  loading?: boolean;
  loadingLabel?: string;
  icon?: ReactNode;
  block?: boolean;
  ref?: Ref<HTMLButtonElement>;
};

export function Button({
  variant = "primary",
  loading = false,
  loadingLabel,
  icon,
  block = variant === "primary" || variant === "danger",
  disabled,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <MuiButton
      type={type}
      {...variants[variant]}
      fullWidth={block}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      startIcon={loading ? <Spinner className="size-4" /> : icon}
      {...props}
    >
      {loading && loadingLabel ? loadingLabel : children}
    </MuiButton>
  );
}

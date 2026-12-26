import MuiButton from "@mui/material/Button";
import type { ComponentProps, ReactNode } from "react";

const variants = {
  primary: { variant: "contained", color: "primary" },
  secondary: { variant: "outlined", color: "primary" },
  link: { variant: "text", color: "primary" },
} as const;

type ButtonLinkProps = Pick<ComponentProps<"a">, "className" | "aria-label" | "target" | "rel"> & {
  href: string;
  variant?: keyof typeof variants;
  children: ReactNode;
};

export function ButtonLink({ variant = "primary", ...props }: ButtonLinkProps) {
  return <MuiButton {...variants[variant]} {...props} />;
}

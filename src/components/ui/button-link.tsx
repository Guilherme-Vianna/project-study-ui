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
  /** For files: a plain anchor, because the router would prefetch the address as a page. */
  download?: boolean;
  children: ReactNode;
};

export function ButtonLink({ variant = "primary", download, ...props }: ButtonLinkProps) {
  return <MuiButton {...variants[variant]} {...(download && { component: "a", download: true })} {...props} />;
}

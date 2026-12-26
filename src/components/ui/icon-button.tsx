import MuiIconButton from "@mui/material/IconButton";
import type { ReactNode, Ref } from "react";

type IconButtonProps = {
  label: string;
  children: ReactNode;
  href?: string;
  disabled?: boolean;
  className?: string;
  onClick?: () => void;
  ref?: Ref<HTMLButtonElement>;
};

export function IconButton({ label, children, ...props }: IconButtonProps) {
  return (
    <MuiIconButton aria-label={label} title={label} {...props}>
      {children}
    </MuiIconButton>
  );
}

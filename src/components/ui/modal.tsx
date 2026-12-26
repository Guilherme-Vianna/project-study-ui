"use client";

import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import { useId, type ReactNode } from "react";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  locked?: boolean;
  size?: "md" | "xl";
  children: ReactNode;
};

export function Modal({ open, onClose, title, description, locked = false, size = "md", children }: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!locked) onClose();
      }}
      fullWidth
      maxWidth={size === "xl" ? "md" : "xs"}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
    >
      <DialogTitle id={titleId} variant="h2">
        {title}
      </DialogTitle>
      <DialogContent className="flex flex-col gap-4">
        {description && (
          <div id={descriptionId} className="text-muted">
            {description}
          </div>
        )}
        {children}
      </DialogContent>
    </Dialog>
  );
}

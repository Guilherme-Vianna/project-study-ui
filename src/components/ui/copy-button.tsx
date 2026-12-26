"use client";

import MuiButton from "@mui/material/Button";
import { useEffect, useState } from "react";
import { CheckIcon, CopyIcon } from "./icons";

type CopyState = "idle" | "copied" | "failed";

export function CopyButton({ text, label = "Copiar link", className = "" }: { text: string; label?: string; className?: string }) {
  const [state, setState] = useState<CopyState>("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(timer);
  }, [state]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  return (
    <MuiButton
      variant="outlined"
      color={state === "copied" ? "success" : "primary"}
      onClick={handleCopy}
      startIcon={state === "copied" ? <CheckIcon /> : <CopyIcon />}
      className={`shrink-0 ${className}`}
    >
      <span aria-live="polite">{state === "copied" ? "Copiado!" : state === "failed" ? "Copie manualmente" : label}</span>
    </MuiButton>
  );
}

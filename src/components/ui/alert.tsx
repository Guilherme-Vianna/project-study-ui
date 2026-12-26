import MuiAlert from "@mui/material/Alert";
import type { ReactNode } from "react";

type Tone = "error" | "info" | "success";

export function Alert({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <MuiAlert severity={tone} role={tone === "error" ? "alert" : "status"}>
      {children}
    </MuiAlert>
  );
}

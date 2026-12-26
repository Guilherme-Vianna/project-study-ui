import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

export function EmptyState({ title, action, children }: { title: string; action?: ReactNode; children?: ReactNode }) {
  return (
    <Paper variant="outlined" className="flex flex-col items-start gap-2 p-6">
      <Typography variant="h2">{title}</Typography>
      {children && <div className="max-w-xl text-muted">{children}</div>}
      {action && <div className="mt-2">{action}</div>}
    </Paper>
  );
}

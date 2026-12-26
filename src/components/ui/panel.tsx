import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { useId, type ReactNode } from "react";

type PanelProps = { title: ReactNode; description?: ReactNode; action?: ReactNode; className?: string; children: ReactNode };

export function Panel({ title, description, action, className = "", children }: PanelProps) {
  const id = useId();
  return (
    <Paper variant="outlined" component="section" aria-labelledby={id} className={`flex min-w-0 flex-col gap-4 p-5 sm:p-6 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <Typography variant="h2" id={id}>
            {title}
          </Typography>
          {description && <p className="mt-1 text-sm text-muted">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </Paper>
  );
}

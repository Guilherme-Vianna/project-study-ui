import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button-link";

type NotFoundNoticeProps = { title: string; href: string; action: string; heading?: "h1" | "h2"; children: ReactNode };

export function NotFoundNotice({ title, href, action, heading = "h1", children }: NotFoundNoticeProps) {
  return (
    <Paper variant="outlined" className="max-w-xl p-6">
      <Typography variant="h2" component={heading}>
        {title}
      </Typography>
      <p className="mt-2 mb-4 text-muted">{children}</p>
      <ButtonLink href={href} variant="secondary">
        {action}
      </ButtonLink>
    </Paper>
  );
}

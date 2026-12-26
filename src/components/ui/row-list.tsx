import Paper from "@mui/material/Paper";
import Link from "next/link";
import type { ReactNode } from "react";

export function RowList({ ordered = false, label, children }: { ordered?: boolean; label?: string; children: ReactNode }) {
  return (
    <Paper variant="outlined" component={ordered ? "ol" : "ul"} aria-label={label} className="divide-y divide-border overflow-hidden">
      {children}
    </Paper>
  );
}

type LinkRowProps = {
  href: string;
  title: string;
  /** Avatar or icon at the start. */
  leading?: ReactNode;
  description?: ReactNode;
  meta?: ReactNode;
  /** Status, number or progress at the end; goes below the text on a phone. */
  trailing?: ReactNode;
  /** Buttons that stay clickable on top of the row. */
  actions?: ReactNode;
};

/** The whole row opens `href`; only the title is the link, so screen readers do not read the row twice. */
export function LinkRow({ href, title, leading, description, meta, trailing, actions }: LinkRowProps) {
  return (
    <li className="group relative flex items-center gap-3 py-3.5 pr-3 pl-4 transition-colors hover:bg-canvas sm:gap-4 sm:pl-5">
      {leading}
      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <div className="min-w-0 flex-1">
          <h3>
            <Link
              href={href}
              className="font-semibold text-ink group-hover:text-primary after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-primary"
            >
              {title}
            </Link>
          </h3>
          {description && <p className="line-clamp-1 text-sm text-ink/80">{description}</p>}
          {meta && <p className="text-sm text-muted">{meta}</p>}
        </div>
        {trailing && <div className="flex shrink-0 flex-wrap items-center gap-2 text-sm">{trailing}</div>}
      </div>
      {actions && <div className="relative flex shrink-0">{actions}</div>}
    </li>
  );
}

export function RowIcon({ children }: { children: ReactNode }) {
  return (
    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded bg-primary-soft text-primary-hover">
      {children}
    </span>
  );
}

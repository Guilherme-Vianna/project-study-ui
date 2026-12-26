import Typography from "@mui/material/Typography";
import Link from "next/link";
import type { ReactNode } from "react";
import { BackIcon } from "@/components/ui/icons";

type PageHeaderProps = {
  title: string;
  eyebrow?: string;
  description?: string;
  /** Avatar beside the title. */
  leading?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
};

export function PageHeader({ title, eyebrow, description, back, leading, actions }: PageHeaderProps) {
  return (
    <div className="mb-6 md:mb-8 [.gap-6>&]:mb-0">
      {back && (
        <Link
          href={back.href}
          className="-ml-0.5 mb-2 inline-flex min-h-8 items-center gap-1 rounded text-sm font-medium text-muted hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <BackIcon className="size-4" /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4 sm:flex-nowrap">
        <div className={leading ? "flex min-w-0 items-center gap-4" : "min-w-0"}>
          {leading}
          <div className="min-w-0">
          <Typography variant="h1">{title}</Typography>
          {eyebrow && <p className="mt-1 text-sm text-muted">{eyebrow}</p>}
          {description && <p className="mt-1 max-w-2xl text-muted">{description}</p>}
          </div>
        </div>
        {actions && <div className="shrink-0 sm:whitespace-nowrap">{actions}</div>}
      </div>
    </div>
  );
}

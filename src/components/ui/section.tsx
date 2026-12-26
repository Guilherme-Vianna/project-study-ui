import Typography from "@mui/material/Typography";
import Link from "next/link";
import type { ReactNode } from "react";

type SectionProps = { title: string; link?: { href: string; label: string }; children: ReactNode };

export function Section({ title, link, children }: SectionProps) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <Typography variant="h2">{title}</Typography>
        {link && (
          <Link href={link.href} className="rounded text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">
            {link.label}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

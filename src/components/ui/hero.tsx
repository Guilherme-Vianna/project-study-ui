import type { ReactNode } from "react";

type HeroProps = { eyebrow: string; title: string; children?: ReactNode; leading?: ReactNode; action?: ReactNode };

/** The one thing to do now. At most one per page. */
export function Hero({ eyebrow, title, children, leading, action }: HeroProps) {
  return (
    <section className="flex flex-col gap-5 rounded-card bg-linear-to-br from-hero-from to-hero-to p-5 text-white shadow-card sm:p-7 md:flex-row md:items-center md:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        {leading}
        <div className="min-w-0">
          <p className="text-sm font-medium text-white/85">{eyebrow}</p>
          <h2 className="font-display text-2xl leading-tight font-bold tracking-tight text-balance md:text-[1.75rem]">{title}</h2>
          {children && <div className="mt-1 text-white/90">{children}</div>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </section>
  );
}

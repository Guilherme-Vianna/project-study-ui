"use client";

import Drawer from "@mui/material/Drawer";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { MoreIcon } from "@/components/ui/icons";
import { NAV_MENU_TOUR_TARGET, navTourTarget } from "@/features/tour/steps";

export type NavItem = { href: string; label: string; icon: ReactNode; count?: number; primary?: boolean };

type MainNavProps = { groups: { title?: string; items: NavItem[] }[]; logo: ReactNode; account: ReactNode };

const focus = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary";

/** Sidebar on large screens; on small ones a bottom bar with the `primary` items and the others behind "Mais". */
export function MainNav({ groups, logo, account }: MainNavProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isCurrent = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const items = groups.flatMap((group) => group.items);
  const others = items.filter((item) => !item.primary);

  return (
    <>
      <div data-main-nav="" className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border bg-surface lg:flex">
        <div className="px-6 pt-6 pb-5">{logo}</div>
        <nav aria-label="Principal" className="flex flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4">
          {groups.map(({ title, items: links }) => (
            <div key={links[0].href}>
              {title && <p className="px-3 pb-1.5 text-xs font-semibold text-muted">{title}</p>}
              <SideLinks items={links} isCurrent={isCurrent} />
            </div>
          ))}
        </nav>
        <div className="border-t border-border p-3">{account}</div>
      </div>

      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-20 flex border-t border-border bg-surface/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        {items
          .filter((item) => item.primary)
          .map((item) => (
            <Link
              key={item.href}
              href={item.href}
              data-tour={navTourTarget(item.href)}
              aria-current={isCurrent(item.href) ? "page" : undefined}
              className={`${tab} ${focus} ${isCurrent(item.href) ? "text-primary" : "text-muted"}`}
            >
              <TabIcon current={isCurrent(item.href)} count={item.count}>
                {item.icon}
              </TabIcon>
              {item.label}
            </Link>
          ))}
        {others.length > 0 && (
          <button
            type="button"
            data-tour={NAV_MENU_TOUR_TARGET}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen(true)}
            className={`${tab} ${focus} cursor-pointer ${others.some(({ href }) => isCurrent(href)) ? "text-primary" : "text-muted"}`}
          >
            <TabIcon current={others.some(({ href }) => isCurrent(href))}>
              <MoreIcon />
            </TabIcon>
            Mais
          </button>
        )}
      </nav>

      <Drawer
        anchor="bottom"
        open={open}
        onClose={() => setOpen(false)}
        slotProps={{ paper: { "aria-label": "Mais opções", className: "rounded-t-card px-3 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]" } }}
      >
        <nav aria-label="Mais opções" onClick={() => setOpen(false)}>
          <SideLinks items={others} isCurrent={isCurrent} />
        </nav>
      </Drawer>
    </>
  );
}

const tab = "flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded text-[0.6875rem] font-semibold";

function TabIcon({ current, count, children }: { current: boolean; count?: number; children: ReactNode }) {
  return (
    <span className={`relative rounded-full px-3.5 py-1 transition-colors ${current ? "bg-primary-soft" : ""}`}>
      {children}
      {Boolean(count) && <Count className="absolute -top-1 right-0">{count}</Count>}
    </span>
  );
}

function SideLinks({ items, isCurrent }: { items: NavItem[]; isCurrent: (href: string) => boolean }) {
  return (
    <ul className="flex flex-col gap-0.5">
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            data-tour={navTourTarget(item.href)}
            aria-current={isCurrent(item.href) ? "page" : undefined}
            className={`flex min-h-10 items-center gap-3 rounded px-3 text-[0.9375rem] transition-colors ${focus} ${
              isCurrent(item.href) ? "bg-primary-soft font-semibold text-primary-hover" : "font-medium text-muted hover:bg-fill hover:text-ink"
            }`}
          >
            {item.icon}
            {item.label}
            {Boolean(item.count) && <Count className="ml-auto">{item.count}</Count>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Count({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={`grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[0.6875rem] font-bold text-on-primary tabular-nums ${className}`}>
      {children}
      <span className="sr-only"> para corrigir</span>
    </span>
  );
}

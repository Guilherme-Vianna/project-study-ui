import type { ReactNode } from "react";

type AppShellProps = { logo: ReactNode; nav: ReactNode; account: ReactNode; children: ReactNode };

/** The top bar is for phones, and for accounts without a role, which have no menu yet. */
export function AppShell({ logo, nav, account, children }: AppShellProps) {
  return (
    <div className="group/shell flex flex-1 flex-col lg:has-[[data-main-nav]]:flex-row">
      <a
        href="#conteudo"
        className="sr-only z-50 rounded bg-surface px-4 py-2 font-semibold text-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Pular para o conteúdo
      </a>
      <header className="flex h-16 shrink-0 items-center justify-between gap-2 px-4 sm:px-6 lg:group-has-[[data-main-nav]]/shell:hidden">
        {logo}
        {account}
      </header>
      {nav}
      <main
        id="conteudo"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 pt-3 pb-8 outline-none group-has-[[data-main-nav]]/shell:max-lg:pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-10 lg:py-10"
      >
        {children}
      </main>
    </div>
  );
}

import { Suspense } from "react";
import { HeaderAccount, HeaderLogo, HeaderNav, HeaderTour } from "@/components/app/app-header";
import { AppShell } from "@/components/app/app-shell";
import { SessionRefresher } from "@/features/auth/components/session-refresher";

export default function AuthenticatedLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SessionRefresher />
      <AppShell
        logo={<HeaderLogo />}
        nav={
          <Suspense fallback={<div data-main-nav="" />}>
            <HeaderNav />
          </Suspense>
        }
        account={
          <Suspense>
            <HeaderAccount />
          </Suspense>
        }
      >
        {children}
      </AppShell>
      <Suspense>
        <HeaderTour />
      </Suspense>
    </>
  );
}

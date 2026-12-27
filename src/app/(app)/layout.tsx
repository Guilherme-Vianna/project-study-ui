import dynamic from "next/dynamic";
import { Suspense } from "react";
import { HeaderAccount, HeaderLogo, HeaderNav, HeaderTour } from "@/components/app/app-header";
import { AppShell } from "@/components/app/app-shell";
import { SessionRefresher } from "@/features/auth/components/session-refresher";

// Loaded this way so the production build leaves it out.
const ActingAs =
  process.env.NODE_ENV === "development" ? dynamic(() => import("@/features/acting-as/components/acting-as").then((module) => module.ActingAs)) : null;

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
      {ActingAs && (
        <Suspense>
          <ActingAs />
        </Suspense>
      )}
    </>
  );
}

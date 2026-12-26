"use client";

import Paper from "@mui/material/Paper";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { HOME_PATH } from "@/lib/routes";
import type { Role } from "@/features/account/roles";
import { hasSeenTour, markTourSeen, NAV_MENU_TOUR_TARGET, START_TOUR_EVENT, TOUR_STEPS } from "@/features/tour/steps";

const AUTO_START_DELAY_MS = 400;
const SPOTLIGHT_PADDING = 6;
const GAP = 12;
const GUTTER = 16;
const CARD_WIDTH = 360;
const CARD_HEIGHT = 280;

type Rect = { top: number; left: number; width: number; height: number };

type ProductTourProps = {
  accountId: string;
  role: Role;
};

export function ProductTour({ accountId, role }: ProductTourProps) {
  const pathname = usePathname();
  const [step, setStep] = useState<number | null>(null);

  const start = useCallback(() => setStep(0), []);

  useEffect(() => {
    if (pathname !== HOME_PATH || hasSeenTour(accountId)) return;
    const timer = window.setTimeout(start, AUTO_START_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [accountId, pathname, start]);

  useEffect(() => {
    window.addEventListener(START_TOUR_EVENT, start);
    return () => window.removeEventListener(START_TOUR_EVENT, start);
  }, [start]);

  if (step === null) return null;

  function finish() {
    markTourSeen(accountId);
    setStep(null);
  }

  return createPortal(
    <TourStepCard steps={TOUR_STEPS[role]} index={step} onChange={setStep} onFinish={finish} />,
    document.body,
  );
}

type TourStepCardProps = {
  steps: (typeof TOUR_STEPS)[Role];
  index: number;
  onChange: (index: number) => void;
  onFinish: () => void;
};

function TourStepCard({ steps, index, onChange, onFinish }: TourStepCardProps) {
  const titleId = useId();
  const bodyId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const current = steps[index];
  const isFirst = index === 0;
  const isLast = index === steps.length - 1;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    return () => previous?.focus();
  }, []);

  useLayoutEffect(() => {
    // The same item exists in the sidebar and in the bottom bar; only one of them is on screen.
    const find = (name: string) => {
      const found = [...document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)];
      return found.find((element) => element.getBoundingClientRect().width > 0) ?? found[0];
    };
    const target = current.target ? find(current.target) : null;
    target?.scrollIntoView({ block: "nearest", inline: "center" });

    // On small screens "Mais" stands in for the items inside it.
    const menuButton = target && find(NAV_MENU_TOUR_TARGET);

    function measure() {
      const box = [target, menuButton].map((element) => element?.getBoundingClientRect()).find((candidate) => candidate && candidate.width > 0);
      setRect(box ? { top: box.top, left: box.left, width: box.width, height: box.height } : null);
    }

    measure();
    primaryRef.current?.focus();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [current]);

  function next() {
    if (isLast) onFinish();
    else onChange(index + 1);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onFinish();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      next();
    } else if (event.key === "ArrowLeft" && !isFirst) {
      event.preventDefault();
      onChange(index - 1);
    } else if (event.key === "Tab") {
      const focusable = [...(cardRef.current?.querySelectorAll<HTMLElement>("button:not(:disabled)") ?? [])];
      const edge = event.shiftKey ? focusable[0] : focusable[focusable.length - 1];
      if (document.activeElement === edge) {
        event.preventDefault();
        (event.shiftKey ? focusable[focusable.length - 1] : focusable[0])?.focus();
      }
    }
  }

  const cardStyle = rect ? cardPosition(rect) : undefined;

  return (
    <div className="fixed inset-0 z-1400" onKeyDown={handleKeyDown}>
      {rect ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded shadow-[0_0_0_9999px_rgb(12_20_34/0.6)] ring-2 ring-primary motion-safe:transition-all motion-safe:duration-300"
          style={{
            top: rect.top - SPOTLIGHT_PADDING,
            left: rect.left - SPOTLIGHT_PADDING,
            width: rect.width + SPOTLIGHT_PADDING * 2,
            height: rect.height + SPOTLIGHT_PADDING * 2,
          }}
        />
      ) : (
        <div aria-hidden="true" className="fixed inset-0 bg-[rgb(12_20_34/0.6)]" />
      )}
      <Paper
        elevation={8}
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        style={cardStyle}
        className={`fixed flex w-[min(22.5rem,calc(100vw-2rem))] flex-col gap-4 p-5 ${
          rect ? "" : "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        }`}
      >
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted">
            {index + 1} de {steps.length}
          </p>
          {!isLast && (
            <Button variant="link" onClick={onFinish}>
              Pular tour
            </Button>
          )}
        </div>
        <div>
          <h2 id={titleId} className="font-display text-lg font-semibold">
            {current.title}
          </h2>
          <p id={bodyId} className="mt-2 text-muted">
            {current.body}
          </p>
        </div>
        <div className="flex items-center justify-end gap-3">
          {!isFirst && (
            <Button variant="secondary" onClick={() => onChange(index - 1)}>
              Voltar
            </Button>
          )}
          <Button ref={primaryRef} block={false} onClick={next}>
            {isLast ? "Concluir" : isFirst ? "Vamos lá" : "Próximo"}
          </Button>
        </div>
      </Paper>
    </div>
  );
}

function cardPosition(rect: Rect) {
  const besideLeft = rect.left + rect.width + SPOTLIGHT_PADDING + GAP;
  if (rect.width < window.innerWidth / 3 && besideLeft + CARD_WIDTH + GUTTER <= window.innerWidth) {
    return { top: Math.max(GUTTER, Math.min(rect.top, window.innerHeight - CARD_HEIGHT - GUTTER)), left: besideLeft };
  }
  const width = Math.min(CARD_WIDTH, window.innerWidth - GUTTER * 2);
  const below = rect.top + rect.height + SPOTLIGHT_PADDING + GAP;
  const vertical = below + CARD_HEIGHT > window.innerHeight ? { bottom: window.innerHeight - rect.top + SPOTLIGHT_PADDING + GAP } : { top: below };
  const left = rect.left + rect.width / 2 - width / 2;
  return {
    ...vertical,
    left: Math.max(GUTTER, Math.min(left, window.innerWidth - GUTTER - width)),
  };
}

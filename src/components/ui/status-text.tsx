import type { ReactNode } from "react";
import { CheckIcon, ClockIcon, CloseIcon, WarningIcon } from "./icons";

const tones = {
  success: { icon: CheckIcon, className: "bg-success-soft text-success" },
  warning: { icon: WarningIcon, className: "bg-accent-soft text-accent" },
  waiting: { icon: ClockIcon, className: "bg-accent-soft text-accent" },
  danger: { icon: CloseIcon, className: "bg-danger-soft text-danger" },
  info: { icon: null, className: "bg-primary-soft text-primary-hover" },
  neutral: { icon: null, className: "bg-fill text-muted" },
};

export function StatusText({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  const { icon: Icon, className } = tones[tone];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.8125rem] font-medium whitespace-nowrap ${className}`}>
      {Icon && <Icon className="size-3.5" />}
      {children}
    </span>
  );
}

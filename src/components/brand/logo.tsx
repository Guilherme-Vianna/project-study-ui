import { PathIcon } from "@/components/ui/icons";

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-ink">
      <span aria-hidden="true" className="grid size-9 place-items-center rounded bg-linear-to-br from-hero-from to-hero-to text-white">
        <PathIcon />
      </span>
      Project Study
    </span>
  );
}

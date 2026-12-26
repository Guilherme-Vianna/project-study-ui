import { initialsOf } from "@/lib/people";

const hues = [25, 60, 145, 200, 260, 320];

/** Initials on a colour that is always the same for the same name. */
export function Avatar({ name, className = "size-10 text-sm" }: { name: string; className?: string }) {
  const hue = hues[[...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % hues.length];
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full font-semibold ${className}`}
      style={{ background: `light-dark(oklch(0.9 0.06 ${hue}), oklch(0.36 0.07 ${hue}))`, color: `light-dark(oklch(0.38 0.1 ${hue}), oklch(0.9 0.06 ${hue}))` }}
    >
      {initialsOf(name)}
    </span>
  );
}

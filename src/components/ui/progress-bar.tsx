import LinearProgress from "@mui/material/LinearProgress";

type ProgressBarProps = { label: string; value: number; max: number; done?: boolean };

export function ProgressBar({ label, value, max, done = false }: ProgressBarProps) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return <LinearProgress variant="determinate" value={percent} color={done ? "success" : "primary"} aria-label={label} className="h-1.5 rounded-sm" />;
}

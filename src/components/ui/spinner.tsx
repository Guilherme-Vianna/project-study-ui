import CircularProgress from "@mui/material/CircularProgress";

export function Spinner({ className = "size-5" }: { className?: string }) {
  return <CircularProgress aria-hidden="true" color="inherit" size="1em" className={className} />;
}

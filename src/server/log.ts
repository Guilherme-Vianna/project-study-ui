/** One JSON object per line, in the shape Cloud Logging understands. */
export function logError(message: string, error: unknown) {
  const cause = error instanceof Error && error.cause instanceof Error ? error.cause.message : undefined;
  console.error(
    JSON.stringify({
      severity: "ERROR",
      message,
      error: error instanceof Error ? error.message : String(error),
      cause,
      stack_trace: error instanceof Error ? error.stack : undefined,
    }),
  );
}

import "server-only";
import { ZodError } from "zod";
import { AppError } from "./errors";
import { logError } from "./log";

function isFrameworkSignal(error: unknown) {
  return typeof error === "object" && error !== null && "digest" in error;
}

/** Wraps a service function: invalid input becomes a 422 `AppError` and unexpected failures are logged once. */
export function service<Args extends unknown[], Result>(run: (...args: Args) => Promise<Result>) {
  return async (...args: Args): Promise<Result> => {
    try {
      return await run(...args);
    } catch (error) {
      if (error instanceof ZodError) throw new AppError(422, "invalid_input", "Invalid input", error.issues);
      if (!(error instanceof AppError) && !isFrameworkSignal(error)) logError("service call failed", error);
      throw error;
    }
  };
}

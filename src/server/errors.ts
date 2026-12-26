export type ErrorCode =
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "invalid_input"
  | "gone"
  | "unavailable"
  | "too_large"
  | "unsupported_type"
  | "already_registered"
  | "other_role"
  | "already_enrolled"
  | "already_assigned"
  | "already_answered"
  | "name_taken"
  | "in_use"
  | "used_by_students"
  | "used_by_exercises"
  | "unknown_subjects"
  | "unknown_skills"
  | "unknown_images"
  | "unknown_exercises"
  | "unknown_steps"
  | "unknown_mock_exams"
  | "hours_required"
  | "exercise_changed";

export type InputIssue = { path: PropertyKey[]; message: string };

/** Expected failures. `status` follows HTTP semantics so pages, actions and route handlers share one vocabulary. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string = code,
    readonly issues: InputIssue[] = [],
  ) {
    super(message);
  }
}

export const unauthorized = () => new AppError(401, "unauthorized", "Not authenticated");
export const forbidden = (message: string) => new AppError(403, "forbidden", message);
export const notFound = (what: string) => new AppError(404, "not_found", `${what} not found`);
export const conflict = (code: ErrorCode, message?: string) => new AppError(409, code, message);
export const unprocessable = (code: ErrorCode, message?: string) => new AppError(422, code, message);

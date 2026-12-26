import "server-only";
import { AppError } from "./errors";
import { logError } from "./log";

/**
 * No storage provider is configured. The next one is implemented here, behind these three functions;
 * until then uploads answer 503 and images have no URL.
 */
export function publicUrl(objectName: string): string | null {
  void objectName;
  return null;
}

export async function uploadObject(objectName: string, data: Buffer, contentType: string): Promise<void> {
  void [objectName, data, contentType];
  throw new AppError(503, "unavailable", "Image storage is not configured");
}

/** Best effort: the database row is the source of truth, so a leftover object is only logged. */
export async function deleteObjects(objectNames: string[]): Promise<void> {
  for (const objectName of objectNames) {
    logError(`could not delete image object ${objectName}`, new Error("Image storage is not configured"));
  }
}

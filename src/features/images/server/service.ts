import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { uuidv7 } from "uuidv7";
import { LIMITS } from "@/features/exercises/model";
import type { ImageRead } from "@/features/exercises/types";
import { requireTeacher } from "@/server/auth/current-user";
import { db } from "@/server/db/client";
import { exerciseImages, exerciseOptions, images } from "@/server/db/schema";
import { write } from "@/server/db/unit-of-work";
import { AppError, conflict, notFound, unprocessable } from "@/server/errors";
import * as input from "@/server/input";
import { service } from "@/server/service";
import { deleteObjects, publicUrl, uploadObject } from "@/server/storage";

type ImageRow = typeof images.$inferSelect;

const EXTENSIONS = { "image/png": "png", "image/jpeg": "jpg", "image/gif": "gif", "image/webp": "webp" } as const;

/** Trusts the bytes, never the type declared by the browser. */
export function detectImageType(data: Buffer): keyof typeof EXTENSIONS | null {
  if (data.subarray(0, 8).equals(Buffer.from("\x89PNG\r\n\x1a\n", "latin1"))) return "image/png";
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  const header = data.toString("latin1", 0, 12);
  if (header.startsWith("GIF87a") || header.startsWith("GIF89a")) return "image/gif";
  if (header.startsWith("RIFF") && header.endsWith("WEBP")) return "image/webp";
  return null;
}

export function toImage(row: ImageRow): ImageRead {
  return {
    id: row.id,
    objectName: row.objectName,
    contentType: row.contentType,
    sizeBytes: row.sizeBytes,
    originalFilename: row.originalFilename,
    createdAt: row.createdAt.toISOString(),
    url: publicUrl(row.objectName),
  };
}

export async function missingImages(teacherId: string, ids: string[]) {
  if (ids.length === 0) return false;
  const found = await db()
    .select({ id: images.id })
    .from(images)
    .where(and(eq(images.teacherId, teacherId), inArray(images.id, ids)));
  return found.length < ids.length;
}

export const uploadImage = service(async (data: Buffer, filename: string): Promise<ImageRead> => {
  const teacher = await requireTeacher();
  if (data.length === 0) throw unprocessable("invalid_input", "Image file is empty");
  if (data.length > LIMITS.imageBytes) throw new AppError(413, "too_large");
  const contentType = detectImageType(data);
  if (!contentType) throw new AppError(415, "unsupported_type");

  const id = uuidv7();
  const objectName = `teachers/${teacher.id}/images/${id}.${EXTENSIONS[contentType]}`;
  await uploadObject(objectName, data, contentType);
  try {
    return await write(teacher.firebaseUid, async (uow) =>
      toImage(
        await uow.insert(images, {
          id,
          teacherId: teacher.id,
          objectName,
          contentType,
          sizeBytes: data.length,
          originalFilename: filename.trim().slice(0, 255) || null,
        }),
      ),
    );
  } catch (error) {
    await deleteObjects([objectName]);
    throw error;
  }
});

export const deleteImage = service(async (imageId: string): Promise<void> => {
  const teacher = await requireTeacher();
  const [image] = await db()
    .select()
    .from(images)
    .where(and(eq(images.id, input.id.parse(imageId)), eq(images.teacherId, teacher.id)));
  if (!image) throw notFound("Image");
  const [shown, inOptions] = await Promise.all([
    db().$count(exerciseImages, eq(exerciseImages.imageId, image.id)),
    db().$count(exerciseOptions, eq(exerciseOptions.imageId, image.id)),
  ]);
  if (shown || inOptions) throw conflict("in_use");
  await write(teacher.firebaseUid, (uow) => uow.deleteIds(images, [image.id]));
  await deleteObjects([image.objectName]);
});

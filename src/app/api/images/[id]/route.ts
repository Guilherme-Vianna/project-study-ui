import { NextResponse } from "next/server";
import { deleteImage } from "@/features/images/server/service";
import { AppError } from "@/server/errors";

export async function DELETE(_: Request, { params }: RouteContext<"/api/images/[id]">) {
  const { id } = await params;
  try {
    await deleteImage(id);
  } catch (error) {
    return new NextResponse(null, { status: error instanceof AppError ? error.status : 500 });
  }
  return new NextResponse(null, { status: 204 });
}

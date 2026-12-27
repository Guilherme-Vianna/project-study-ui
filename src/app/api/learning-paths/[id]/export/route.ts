import { NextResponse } from "next/server";
import { pathFileName } from "@/features/learning-paths/model";
import { exportLearningPath } from "@/features/learning-paths/server/transfer";
import { AppError } from "@/server/errors";

export async function GET(_: Request, { params }: RouteContext<"/api/learning-paths/[id]/export">) {
  const { id } = await params;
  try {
    const file = await exportLearningPath(id);
    return new NextResponse(JSON.stringify(file, null, 2), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": `attachment; filename="${pathFileName(file.title)}"`,
        "cache-control": "private, no-store",
      },
    });
  } catch (error) {
    return new NextResponse(null, { status: error instanceof AppError ? error.status : 500 });
  }
}

import { NextResponse } from "next/server";
import { IMAGE_UPLOADS_ENABLED, LIMITS } from "@/features/exercises/model";
import { uploadImage } from "@/features/images/server/service";
import { AppError } from "@/server/errors";

const messages: Record<number, string> = {
  401: "Sua sessão expirou. Entre de novo.",
  403: "Só professores podem enviar imagens.",
  413: "A imagem passa de 5 MB. Escolha um arquivo menor.",
  415: "Use uma imagem PNG, JPEG, GIF ou WebP.",
  422: "O arquivo está vazio ou corrompido.",
  503: "O envio de imagens está indisponível no momento.",
};

function failure(status: number) {
  return NextResponse.json({ error: messages[status] ?? "Não foi possível enviar a imagem. Tente de novo." }, { status });
}

export async function POST(request: Request) {
  if (!IMAGE_UPLOADS_ENABLED) return failure(503);
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return failure(422);
  if (file.size > LIMITS.imageBytes) return failure(413);
  try {
    const image = await uploadImage(Buffer.from(await file.arrayBuffer()), file.name);
    return NextResponse.json({ id: image.id, url: image.url, name: image.originalFilename }, { status: 201 });
  } catch (error) {
    return failure(error instanceof AppError ? error.status : 500);
  }
}

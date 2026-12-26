"use client";

import { Button } from "@/components/ui/button";
import { ImageIcon } from "@/components/ui/icons";
import { useRef, useState } from "react";
import { Spinner } from "@/components/ui/spinner";
import { IMAGE_TYPES, type DraftImage } from "@/features/exercises/model";
import { uploadImage } from "@/features/exercises/upload";

type ImageUploadButtonProps = {
  label: string;
  multiple?: boolean;
  maxFiles?: number;
  disabled?: boolean;
  onUploaded: (image: DraftImage) => void;
  onError: (message: string) => void;
};

export function ImageUploadButton({
  label,
  multiple = false,
  maxFiles = 1,
  disabled = false,
  onUploaded,
  onError,
}: ImageUploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);

  async function handleFiles(files: FileList | null) {
    const selected = [...(files ?? [])].slice(0, maxFiles);
    if (inputRef.current) inputRef.current.value = "";
    if (!selected.length) return;
    if ((files?.length ?? 0) > maxFiles) onError(`Só cabem mais ${maxFiles} imagens; enviamos as primeiras.`);
    setUploading((count) => count + selected.length);
    await Promise.all(
      selected.map(async (file) => {
        const result = await uploadImage(file);
        setUploading((count) => count - 1);
        if (result.ok) onUploaded(result.image);
        else onError(result.error);
      }),
    );
  }

  const busy = uploading > 0;

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        multiple={multiple}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => handleFiles(event.target.files)}
      />
      <Button variant="secondary" disabled={disabled || busy || maxFiles <= 0} icon={busy ? <Spinner className="size-4" /> : <ImageIcon />} onClick={() => inputRef.current?.click()}>
        <span aria-live="polite">{busy ? `Enviando${uploading > 1 ? ` ${uploading}` : ""}…` : label}</span>
      </Button>
    </>
  );
}

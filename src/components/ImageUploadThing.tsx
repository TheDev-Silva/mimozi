"use client";

import { UploadDropzone } from "@uploadthing/react";
import { OurFileRouter } from "../app/api/uploadthing/core";

export function ImageUploader({
  onImageUploaded,
}: {
  onImageUploaded: (url: string) => void;
}) {
  return (
    <div className="p-6 border-2 border-dashed border-pink-300 rounded-2xl bg-pink-50/20">
      <UploadDropzone<OurFileRouter, "mimoziImageUploader">
        endpoint="mimoziImageUploader"
        onClientUploadComplete={(res) => {
          if (res && res[0]) {
            onImageUploaded(res[0].url);
            alert("Upload realizado com sucesso!");
          }
        }}
        onUploadError={(error: Error) => {
          alert(`Erro ao enviar imagem: ${error.message}`);
        }}
      />
    </div>
  );
}

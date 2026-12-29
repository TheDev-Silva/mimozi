import { createUploadthing, type FileRouter } from "uploadthing/server";
import { UploadThingError } from "@uploadthing/shared";

const f = createUploadthing();

export const ourFileRouter = {
  // Rota para upload de imagens de produtos da Mimozi
  mimoziImageUploader: f({
    image: { maxFileSize: "4MB", maxFileCount: 5 },
  })
    .middleware(async () => {
      // Validação simples (você pode validar o token JWT aqui se desejar)
      return { uploadedBy: "admin_mimozi" };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      console.log("Upload concluído por:", metadata.uploadedBy);
      console.log("URL pública do arquivo:", file.url);

      // Aqui você já tem o file.url pronto para salvar no banco via Prisma!
      return { url: file.url };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;

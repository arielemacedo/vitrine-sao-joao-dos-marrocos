import multer from "multer";
import { env } from "../config/env.js";

/**
 * Multer com memoryStorage: o arquivo vai da memória direto para o Storage.
 * O tipo real é confirmado depois, pelos bytes (services/imagemService.ts).
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.UPLOAD_MAX_MB * 1024 * 1024,
    files: 1,
    fields: 20,
    fieldSize: 100 * 1024,
  },
});

/** Aceita um único arquivo no campo informado (`imagem` ou `foto`). */
export const uploadImagem = (campo: "imagem" | "foto") => upload.single(campo);

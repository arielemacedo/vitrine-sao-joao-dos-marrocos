import { randomUUID } from "node:crypto";
import { fileTypeFromBuffer } from "file-type";
import sharp from "sharp";
import { env } from "../config/env.js";
import {
  BUCKET_PRODUTORES,
  BUCKET_PRODUTOS,
  supabaseAdmin,
} from "../config/supabase.js";
import { erroDoSupabase, erros } from "../utils/erros.js";

const TIPOS_ACEITOS: Record<string, "jpeg" | "png" | "webp"> = {
  "image/jpeg": "jpeg",
  "image/png": "png",
  "image/webp": "webp",
};

/**
 * Valida a imagem e a envia ao Storage em `{produtorId}/{prefixo}{uuid}.{ext}`.
 * O sharp reprocessa a imagem: tira os metadados EXIF (que podem ter a
 * localização), corrige a rotação e limita o maior lado a 1600 px.
 * Retorna o caminho salvo, que vai para o banco.
 */
export async function enviarImagem(
  bucket: string,
  produtorId: string,
  arquivo: Express.Multer.File | undefined,
  prefixo = "",
): Promise<string> {
  if (!arquivo || arquivo.size === 0) {
    throw erros.validacao([
      { campo: arquivo?.fieldname ?? "imagem", mensagem: "Envie uma imagem" },
    ]);
  }

  const tipo = await fileTypeFromBuffer(arquivo.buffer);
  const formato = tipo ? TIPOS_ACEITOS[tipo.mime] : undefined;
  if (!tipo || !formato) throw erros.midiaNaoSuportada();

  let buffer: Buffer;
  try {
    buffer = await sharp(arquivo.buffer)
      .rotate()
      .resize({
        width: 1600,
        height: 1600,
        fit: "inside",
        withoutEnlargement: true,
      })
      .toFormat(formato)
      .toBuffer();
  } catch {
    throw erros.midiaNaoSuportada(); // cabeçalho válido, mas conteúdo corrompido
  }

  const caminho = `${produtorId}/${prefixo}${randomUUID()}.${tipo.ext}`;
  const { error } = await supabaseAdmin.storage
    .from(bucket)
    .upload(caminho, buffer, {
      contentType: tipo.mime,
      upsert: false,
      cacheControl: "31536000",
    });
  if (error) throw erroDoSupabase(error, "enviar imagem");
  return caminho;
}

/**
 * Apaga uma imagem do Storage. Nunca apaga a foto padrão nem arquivos fora da
 * pasta do produtor. Uma falha aqui só é mostrada no console, sem interromper a operação.
 */
export async function removerImagem(
  bucket: string,
  caminho: string,
  produtorId: string,
): Promise<void> {
  if (caminho === env.FOTO_PADRAO_PATH || !caminho.startsWith(`${produtorId}/`))
    return;
  const { error } = await supabaseAdmin.storage.from(bucket).remove([caminho]);
  if (error)
    console.error(
      `Falha ao apagar a imagem ${bucket}/${caminho}:`,
      error.message,
    );
}

/** Apaga todas as imagens do produtor (pasta `{produtorId}/` nos dois buckets). */
export async function removerPastaDoProdutor(
  produtorId: string,
): Promise<void> {
  for (const bucket of [BUCKET_PRODUTOS, BUCKET_PRODUTORES]) {
    const { data } = await supabaseAdmin.storage
      .from(bucket)
      .list(produtorId, { limit: 1000 });
    const caminhos = (data ?? []).map(
      (arquivo) => `${produtorId}/${arquivo.name}`,
    );
    if (caminhos.length === 0) continue;
    const { error } = await supabaseAdmin.storage.from(bucket).remove(caminhos);
    if (error)
      console.error(
        `Falha ao apagar a pasta ${bucket}/${produtorId}:`,
        error.message,
      );
  }
}

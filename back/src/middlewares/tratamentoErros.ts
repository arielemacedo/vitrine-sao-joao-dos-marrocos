import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { env } from "../config/env.js";
import { ErroApi, erros } from "../utils/erros.js";

/** 404 para rotas inexistentes. */
export function rotaNaoEncontrada(_req: Request, _res: Response, next: NextFunction) {
  next(erros.naoEncontrado("Rota não encontrada"));
}

function converterErro(erro: unknown): ErroApi {
  if (erro instanceof ErroApi) return erro;

  if (erro instanceof multer.MulterError) {
    if (erro.code === "LIMIT_FILE_SIZE") {
      return erros.arquivoMuitoGrande(`A imagem deve ter no máximo ${env.UPLOAD_MAX_MB} MB`);
    }
    return erros.validacao([{ campo: erro.field ?? "arquivo", mensagem: "Envie uma única imagem, no campo certo" }]);
  }

  // Corpo inválido: JSON malformado, corpo grande demais ou multipart quebrado.
  const status = (erro as { status?: number })?.status;
  if (status === 413) return erros.arquivoMuitoGrande("Corpo da requisição acima do limite de 100 KB");
  if ((status && status < 500) || (erro instanceof Error && /multipart|unexpected end of form/i.test(erro.message))) {
    return erros.validacao([{ campo: "corpo", mensagem: "Corpo da requisição malformado" }]);
  }

  console.error("Erro inesperado:", erro);
  return erros.interno();
}

/** Tratador final: todas as respostas de erro seguem o formato do RNF01. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function tratarErros(erro: unknown, _req: Request, res: Response, _next: NextFunction) {
  const apiErro = converterErro(erro);
  res.status(apiErro.status).json({
    erro: {
      codigo: apiErro.codigo,
      mensagem: apiErro.message,
      ...(apiErro.detalhes !== undefined ? { detalhes: apiErro.detalhes } : {}),
    },
  });
}

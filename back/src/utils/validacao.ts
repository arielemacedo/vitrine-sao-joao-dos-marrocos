import type { z } from "zod";
import { erros, type DetalheErro } from "./erros.js";

export function detalhesZod(erro: z.ZodError): DetalheErro[] {
  return erro.issues.map((issue) => ({
    campo: issue.path.length > 0 ? issue.path.join(".") : "corpo",
    mensagem: issue.message,
  }));
}

/** Valida `dados` com o esquema; se estiver errado, lança 400 ERRO_VALIDACAO. */
export function validar<S extends z.ZodType>(
  esquema: S,
  dados: unknown,
): z.output<S> {
  const resultado = esquema.safeParse(dados ?? {});
  if (!resultado.success) throw erros.validacao(detalhesZod(resultado.error));
  return resultado.data;
}

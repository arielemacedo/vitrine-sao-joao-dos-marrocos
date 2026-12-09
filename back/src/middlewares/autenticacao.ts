import type { NextFunction, Request, Response } from "express";
import { supabaseAdmin } from "../config/supabase.js";
import type { ProdutorAutenticadoDto } from "../dto/produtorDto.js";
import * as produtorService from "../services/produtorService.js";
import { erroDoSupabase, erros } from "../utils/erros.js";

declare global {
  namespace Express {
    interface Request {
      produtor?: ProdutorAutenticadoDto;
      tokenAcesso?: string;
    }
  }
}

export async function autenticar(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const [esquema, token] = req.headers.authorization?.split(" ") ?? [];
  if (esquema !== "Bearer" || !token)
    throw erros.naoAutenticado("Token de acesso ausente");

  const { data, error } = await supabaseAdmin.auth.getClaims(token);
  if (error?.name === "AuthRetryableFetchError")
    throw erroDoSupabase(error, "validar token");
  const id = data?.claims.sub;
  if (error || !id)
    throw erros.naoAutenticado("Token de acesso inválido ou expirado");

  // Produtor rejeitado/excluído: o token ainda pode ser válido, mas o perfil não existe.
  const produtor = await produtorService.buscarAutenticado(id);
  if (!produtor) throw erros.naoAutenticado("Sessão inválida");

  req.produtor = produtor;
  req.tokenAcesso = token;
  next();
}

/** Exige `autorizado = true` (403 PRODUTOR_NAO_AUTORIZADO). Use depois de `autenticar`. */
export function exigirAutorizado(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  if (!req.produtor?.autorizado) throw erros.naoAutorizado();
  next();
}

/** Exige `admin = true` (403 ACESSO_NEGADO). Use depois de `autenticar`. */
export function exigirAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.produtor?.admin || !req.produtor.autorizado)
    throw erros.acessoNegado("Rota exclusiva do administrador");
  next();
}

import type { z } from "zod";
import type { esquemaAtualizarPerfil, esquemaTrocarSenha } from "./esquemas.js";

/** Linha da tabela `produtores` (snake_case). */
export interface ProdutorDbDto {
  id: string;
  nome: string;
  email: string;
  telefone: string;
  bio: string | null;
  foto_path: string;
  admin: boolean;
  autorizado: boolean;
  criado_em: string;
}

/** Produtor logado, anexado à requisição pelo middleware `autenticar`. */
export type ProdutorAutenticadoDto = Pick<ProdutorDbDto, "id" | "email" | "admin" | "autorizado">;

// ---------- Requisição ----------

export type AtualizarPerfilRequestDto = z.infer<typeof esquemaAtualizarPerfil>;
export type TrocarSenhaRequestDto = z.infer<typeof esquemaTrocarSenha>;

// ---------- Resposta ----------

/** Perfil completo (dono do perfil e administrador). */
export interface ProdutorResponseDto {
  id: string;
  nome: string;
  email: string;
  telefone: string;
  bio: string | null;
  fotoUrl: string;
  admin: boolean;
  autorizado: boolean;
  criadoEm: string;
}

/** Página pública do produtor: sem e-mail, admin e autorizado. */
export type ProdutorPublicoResponseDto = Pick<ProdutorResponseDto, "id" | "nome" | "telefone" | "bio" | "fotoUrl">;

/** Nome e foto, junto de cada produto da vitrine. */
export type ProdutorResumoResponseDto = Pick<ProdutorResponseDto, "id" | "nome" | "fotoUrl">;

/** Solicitação de cadastro vista pelo administrador. */
export type SolicitacaoResponseDto = Pick<
  ProdutorResponseDto,
  "id" | "nome" | "email" | "telefone" | "bio" | "fotoUrl" | "criadoEm"
>;

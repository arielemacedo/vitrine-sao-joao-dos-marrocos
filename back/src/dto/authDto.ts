import type { z } from "zod";
import type {
  esquemaCadastro,
  esquemaLogin,
  esquemaRenovar,
} from "./esquemas.js";
import type { ProdutorResponseDto } from "./produtorDto.js";

// ---------- Requisição ----------

/** Cadastro simplificado: bio opcional e sem foto (começa com a foto padrão). */
export type CadastroRequestDto = z.infer<typeof esquemaCadastro>;
export type LoginRequestDto = z.infer<typeof esquemaLogin>;
export type RenovarRequestDto = z.infer<typeof esquemaRenovar>;

// ---------- Resposta ----------

export interface TokensResponseDto {
  tokenAcesso: string;
  tokenRenovacao: string;
  expiraEm: number;
}

export interface LoginResponseDto extends TokensResponseDto {
  produtor: ProdutorResponseDto;
}

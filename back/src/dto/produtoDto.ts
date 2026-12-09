import type { z } from "zod";
import type {
  esquemaAtualizarProduto,
  esquemaCriarProduto,
} from "./esquemas.js";
import type { ProdutorResumoResponseDto } from "./produtorDto.js";

export const CATEGORIAS = [
  "Verdura",
  "Fruta",
  "Artesanal",
  "Hortaliças",
  "Cereais",
  "Grãos",
] as const;
export const UNIDADES = ["KG", "UN"] as const;
export const SITUACOES = ["Ativo", "Inativo"] as const;

export type CategoriaProduto = (typeof CATEGORIAS)[number];
export type UnidadeProduto = (typeof UNIDADES)[number];
export type SituacaoProduto = (typeof SITUACOES)[number];

/** Categoria de cada tipo: o backend define a categoria a partir do tipo. */
export const CATEGORIA_POR_TIPO = {
  Milho: "Cereais",
  Maracujá: "Fruta",
  Quiabo: "Hortaliças",
  Feijão: "Grãos",
  "Cheiro-verde": "Verdura",
  Farinha: "Cereais",
  "Polpa de fruta": "Artesanal",
  Banana: "Fruta",
  Macaxeira: "Hortaliças",
  Pimenta: "Hortaliças",
  Doce: "Artesanal",
} as const satisfies Record<string, CategoriaProduto>;

export type TipoProduto = keyof typeof CATEGORIA_POR_TIPO;

/** Lista fixa de tipos de produto vendidos. */
export const TIPOS = Object.keys(CATEGORIA_POR_TIPO) as [
  TipoProduto,
  ...TipoProduto[],
];

/** Linha da tabela `produtos` (snake_case). */
export interface ProdutoDbDto {
  id: string;
  produtor_id: string;
  nome: string;
  tipo: string;
  categoria: CategoriaProduto;
  preco: number | string;
  unidade: UnidadeProduto;
  descricao: string | null;
  imagem_path: string;
  situacao: SituacaoProduto;
  criado_em: string;
}

/** Produto com o produtor junto (consulta com junção). */
export type ProdutoComProdutorDbDto = ProdutoDbDto & {
  produtor: { id: string; nome: string; foto_path: string };
};

// ---------- Requisição ----------

export type CriarProdutoRequestDto = z.infer<typeof esquemaCriarProduto>;
export type AtualizarProdutoRequestDto = z.infer<
  typeof esquemaAtualizarProduto
>;

// ---------- Resposta ----------

/** Produto como a API devolve (camelCase). */
export interface ProdutoResponseDto {
  id: string;
  produtorId: string;
  nome: string;
  tipo: string;
  categoria: CategoriaProduto;
  preco: number;
  unidade: UnidadeProduto;
  descricao: string | null;
  imagemUrl: string;
  situacao: SituacaoProduto;
  criadoEm: string;
}

/** Produto da vitrine, com nome e foto do produtor. */
export type ProdutoPublicoResponseDto = ProdutoResponseDto & {
  produtor: ProdutorResumoResponseDto;
};

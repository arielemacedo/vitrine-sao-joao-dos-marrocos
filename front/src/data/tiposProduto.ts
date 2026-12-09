export const CATEGORIAS_PRODUTO = [
  "Verdura",

  "Fruta",

  "Artesanal",

  "Hortaliças",

  "Cereais",

  "Grãos",
] as const;

export type ProductCategory = (typeof CATEGORIAS_PRODUTO)[number];

// Lista da versão 73840c5 do backend da equipe; sem conexão com a API.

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
} as const satisfies Record<string, ProductCategory>;

export type TipoProduto = keyof typeof CATEGORIA_POR_TIPO;
export const TIPOS_PRODUTO = Object.keys(CATEGORIA_POR_TIPO) as TipoProduto[];

export function obterCategoriaDoTipo(
  type: string,
): ProductCategory | undefined {
  return Object.prototype.hasOwnProperty.call(CATEGORIA_POR_TIPO, type)
    ? CATEGORIA_POR_TIPO[type as keyof typeof CATEGORIA_POR_TIPO]
    : undefined;
}

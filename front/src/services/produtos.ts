import { chamarApiAutenticada } from "./autenticacao"
import { converterProduto, type ProdutoApi } from "./catalogo"
import type { Product, ProductStatus, ProductUnit } from "../types"

/** Campos que o produtor envia; a categoria é definida pelo backend a partir do tipo. */
export interface DadosProduto {
  nome: string
  tipo: string
  preco: number
  unidade: ProductUnit
  descricao?: string
  situacao: ProductStatus
}

function montarFormulario(dados: DadosProduto, imagem?: Blob): FormData {
  const formulario = new FormData()
  formulario.set("nome", dados.nome)
  formulario.set("tipo", dados.tipo)
  formulario.set("preco", dados.preco.toFixed(2))
  formulario.set("unidade", dados.unidade)
  // Texto vazio no multipart é gravado como null pelo backend (limpa a descrição).
  formulario.set("descricao", dados.descricao ?? "")
  formulario.set("situacao", dados.situacao)
  if (imagem) formulario.set("imagem", imagem, "produto.jpg")
  return formulario
}

const caminhoProduto = (id: string) => `/meus-produtos/${encodeURIComponent(id)}`

export async function listarMeusProdutos(): Promise<Product[]> {
  const resposta = await chamarApiAutenticada<{ dados: ProdutoApi[] }>("/meus-produtos", { cache: "no-store" })
  if (!Array.isArray(resposta?.dados)) {
    throw new Error("Não foi possível ler seus produtos. Tente novamente.")
  }
  return resposta.dados.map(converterProduto)
}

export async function criarProduto(dados: DadosProduto, imagem: Blob): Promise<Product> {
  return converterProduto(
    await chamarApiAutenticada<ProdutoApi>("/meus-produtos", {
      method: "POST",
      body: montarFormulario(dados, imagem),
    }),
  )
}

/** Sem imagem nova, a foto atual é mantida. */
export async function atualizarProduto(id: string, dados: DadosProduto, imagem?: Blob): Promise<Product> {
  return converterProduto(
    await chamarApiAutenticada<ProdutoApi>(caminhoProduto(id), {
      method: "PATCH",
      body: montarFormulario(dados, imagem),
    }),
  )
}

export async function alterarSituacaoProduto(id: string, situacao: ProductStatus): Promise<Product> {
  return converterProduto(
    await chamarApiAutenticada<ProdutoApi>(`${caminhoProduto(id)}/situacao`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ situacao }),
    }),
  )
}

export async function excluirProdutoApi(id: string): Promise<void> {
  await chamarApiAutenticada<void>(caminhoProduto(id), { method: "DELETE" })
}

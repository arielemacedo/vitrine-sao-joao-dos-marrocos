import { chamarApi } from "./api"
import { Product, Producer } from "../types"
import { listarProdutosPublicos } from "../utils/catalogo"
import associationLogo from "../assets/logo-associacao.png"

export interface ProdutoApi {
  id: string
  produtorId: string
  nome: string
  tipo: string
  categoria: Product["category"]
  preco: number
  unidade: Product["unit"]
  descricao: string | null
  imagemUrl: string
  situacao: Product["status"]
  criadoEm: string
}
export interface ProdutorPublicoApi {
  id: string
  nome: string
  telefone: string
  bio: string | null
  fotoUrl: string
}
export function converterProduto(produto: ProdutoApi): Product {
  if (!produto?.id || !produto.produtorId || !produto.nome || !Number.isFinite(produto.preco) || produto.preco <= 0 || !["KG", "UN"].includes(produto.unidade)) {
    throw new Error("A API retornou um produto inválido. Tente atualizar o catálogo.")
  }
  return {
    id: produto.id, producerId: produto.produtorId, name: produto.nome,
    type: produto.tipo, category: produto.categoria, price: produto.preco,
    unit: produto.unidade, description: produto.descricao ?? undefined,
    image: produto.imagemUrl, status: produto.situacao, createdAt: produto.criadoEm,
  }
}
export function converterProdutorPublico(produtor: ProdutorPublicoApi): Producer {
  if (!produtor?.id || !produtor.nome || typeof produtor.telefone !== "string") {
    throw new Error("A API retornou um produtor inválido. Tente atualizar o catálogo.")
  }
  return {
    id: produtor.id, name: produtor.nome, phone: produtor.telefone,
    bio: produtor.bio ?? undefined, avatar: produtor.fotoUrl || associationLogo,
    admin: false, authorized: true,
  }
}
export async function carregarCatalogo() {
  // Uma falha não transforma uma resposta parcial em catálogo vazio confirmado.
  const [produtos, produtores] = await Promise.all([
    chamarApi<{ dados: ProdutoApi[] }>("/produtos", { cache: "no-store" }),
    chamarApi<{ dados: ProdutorPublicoApi[] }>("/produtores", { cache: "no-store" }),
  ])
  if (!Array.isArray(produtos?.dados) || !Array.isArray(produtores?.dados)) {
    throw new Error("Não foi possível ler o catálogo completo. Tente novamente.")
  }
  const publicProducers = produtores.dados.map(converterProdutorPublico)
  const activeProducts = listarProdutosPublicos(produtos.dados.map(converterProduto), publicProducers)
  return { publicProducers, activeProducts }
}

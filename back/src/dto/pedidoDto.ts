import type { z } from "zod";
import type { esquemaPedido } from "./esquemas.js";
import type { SituacaoProduto, UnidadeProduto } from "./produtoDto.js";

// ---------- Requisição ----------

export type PedidoRequestDto = z.infer<typeof esquemaPedido>;
export type ItemPedidoRequestDto = PedidoRequestDto["itens"][number];

// ---------- Banco ----------

/** Produto lido do banco para montar o pedido (preço atual). */
export interface ProdutoPedidoDbDto {
  id: string;
  nome: string;
  tipo: string;
  unidade: UnidadeProduto;
  preco: number | string;
  situacao: SituacaoProduto;
  produtor: { id: string; nome: string; telefone: string; autorizado: boolean };
}

// ---------- Resposta ----------

export interface ItemPedidoResponseDto {
  produtoId: string;
  nome: string;
  tipo: string;
  unidade: UnidadeProduto;
  preco: number;
  quantidade: number;
  subtotal: number;
}

/** Um pedido por produtor, com o link do WhatsApp. */
export interface PedidoProdutorResponseDto {
  produtor: { id: string; nome: string };
  itens: ItemPedidoResponseDto[];
  total: number;
  mensagem: string;
  urlWhatsapp: string;
}

export interface ItemIndisponivelResponseDto {
  produtoId: string;
  quantidade: number;
  motivo: "INEXISTENTE" | "INATIVO" | "QUANTIDADE_INVALIDA";
}

export interface PedidoResponseDto {
  pedidos: PedidoProdutorResponseDto[];
  itensIndisponiveis: ItemIndisponivelResponseDto[];
}

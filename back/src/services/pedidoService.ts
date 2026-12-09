import type { Request, Response } from "express";
import { supabaseAdmin } from "../config/supabase.js";
import { esquemaPedido } from "../dto/esquemas.js";
import type { ProdutoPedidoDbDto } from "../dto/pedidoDto.js";
import { ErroApi, erroDoSupabase } from "../utils/erros.js";
import { validar } from "../utils/validacao.js";
import { montarPedidos } from "./calculoPedidoService.js";

/** Produtos do pedido com o preço ATUAL do banco (nunca o preço enviado pelo cliente). */
async function buscarProdutosDoPedido(
  ids: string[],
): Promise<ProdutoPedidoDbDto[]> {
  const { data, error } = await supabaseAdmin
    .from("produtos")
    .select(
      "id, nome, tipo, unidade, preco, situacao, produtor:produtores!inner(id, nome, telefone, autorizado)",
    )
    .in("id", ids);
  if (error) throw erroDoSupabase(error, "buscar produtos do pedido");
  return (data ?? []) as unknown as ProdutoPedidoDbDto[];
}

/** POST /pedidos/whatsapp */
export async function gerarPedidosWhatsapp(req: Request, res: Response) {
  const { nomeCliente, itens } = validar(esquemaPedido, req.body);
  const produtos = await buscarProdutosDoPedido(
    itens.map((item) => item.produtoId),
  );
  const resultado = montarPedidos(nomeCliente, itens, produtos);

  if (resultado.pedidos.length === 0) {
    throw new ErroApi(
      422,
      "NENHUM_ITEM_VALIDO",
      "Nenhum item do pedido está disponível",
      resultado.itensIndisponiveis,
    );
  }
  res.json(resultado);
}

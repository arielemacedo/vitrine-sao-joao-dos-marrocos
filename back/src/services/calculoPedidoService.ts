import type {
  ItemIndisponivelResponseDto,
  ItemPedidoRequestDto,
  ItemPedidoResponseDto,
  PedidoResponseDto,
  ProdutoPedidoDbDto,
} from "../dto/pedidoDto.js";
import type { UnidadeProduto } from "../dto/produtoDto.js";

/**
 * Regras do pedido via WhatsApp (RF14, RN08). Sem acesso ao banco, para
 * poderem ser testadas isoladamente. Os valores em dinheiro são calculados
 * em centavos inteiros (BigInt), para não ter erro de arredondamento.
 */

/** RN08: soma itens repetidos do mesmo produto, mantendo a ordem da primeira ocorrência. */
export function somarItensRepetidos(itens: ItemPedidoRequestDto[]): ItemPedidoRequestDto[] {
  const quantidades = new Map<string, number>();
  for (const { produtoId, quantidade } of itens) {
    const id = produtoId.toLowerCase();
    // toFixed evita ruído de ponto flutuante (ex.: 0.1 + 0.2)
    quantidades.set(id, Number(((quantidades.get(id) ?? 0) + quantidade).toFixed(6)));
  }
  return [...quantidades].map(([produtoId, quantidade]) => ({ produtoId, quantidade }));
}

/** RN08: UN = inteiro de 1 a 999; KG = maior que zero, até 999, com até 3 casas decimais. */
export function quantidadeValida(quantidade: number, unidade: UnidadeProduto): boolean {
  if (!(quantidade > 0 && quantidade <= 999)) return false;
  if (unidade === "UN") return Number.isInteger(quantidade);
  return Number.isInteger(Number((quantidade * 1000).toFixed(6)));
}

/** Subtotal em centavos: preço × quantidade, arredondando meio centavo para cima. */
export function subtotalCentavos(preco: number, quantidade: number): bigint {
  const precoCentavos = BigInt(Math.round(preco * 100));
  const quantidadeMilesimos = BigInt(Math.round(quantidade * 1000));
  return (precoCentavos * quantidadeMilesimos + 500n) / 1000n;
}

const formatoMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const formatoQuantidade = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3, useGrouping: false });

/** "R$ 1.234,56" (troca o espaço especial do Intl por um espaço comum). */
export function formatarMoeda(valor: number): string {
  return formatoMoeda.format(valor).replace(/\s/g, " ");
}

/** "2,5", "3", "0,125". */
export function formatarQuantidade(quantidade: number): string {
  return formatoQuantidade.format(quantidade);
}

/** Linha do resumo: "8x Cheiro-verde ........ R$ 20,00" ou "1,5 kg Tomate .... R$ 10,50". */
function linhaDoItem(item: ItemPedidoResponseDto): string {
  const quantidade =
    item.unidade === "KG" ? `${formatarQuantidade(item.quantidade)} kg` : `${item.quantidade}x`;
  const rotulo = `${quantidade} ${item.nome}`;
  const pontos = ".".repeat(Math.max(3, 30 - rotulo.length));
  return `${rotulo} ${pontos} ${formatarMoeda(item.subtotal)}`;
}

/** Mensagem do WhatsApp no formato aprovado (resumo pontilhado). */
export function montarMensagem(nomeCliente: string, itens: ItemPedidoResponseDto[], total: number): string {
  return [
    "Olá! Tudo bem? 😊",
    "",
    "Gostaria de fazer um pedido:",
    "",
    `*Nome:* ${nomeCliente}`,
    "",
    "━━━━━━━━━━━━━━",
    "*RESUMO DO PEDIDO*",
    "",
    ...itens.map(linhaDoItem),
    "",
    "━━━━━━━━━━━━━━",
    `*TOTAL: ${formatarMoeda(total)}*`,
    "",
    "Como podemos combinar a entrega ou retirada e o pagamento?",
    "",
    "Obrigada pela atenção! 💚",
  ].join("\n");
}

/**
 * Monta um pedido por produtor (RF14). `produtos` são os dados ATUAIS do banco.
 * Itens inexistentes, inativos ou com quantidade inválida vão para `itensIndisponiveis`.
 */
export function montarPedidos(
  nomeCliente: string,
  itensSolicitados: ItemPedidoRequestDto[],
  produtos: ProdutoPedidoDbDto[],
): PedidoResponseDto {
  const itensIndisponiveis: ItemIndisponivelResponseDto[] = [];
  const grupos = new Map<string, { produtor: ProdutoPedidoDbDto["produtor"]; itens: ItemPedidoResponseDto[]; total: bigint }>();

  for (const { produtoId, quantidade } of somarItensRepetidos(itensSolicitados)) {
    const produto = produtos.find((p) => p.id.toLowerCase() === produtoId);
    const preco = Number(produto?.preco);

    // Produto de produtor não autorizado é informado como INEXISTENTE.
    if (!produto || !produto.produtor.autorizado) {
      itensIndisponiveis.push({ produtoId, quantidade, motivo: "INEXISTENTE" });
    } else if (produto.situacao !== "Ativo") {
      itensIndisponiveis.push({ produtoId, quantidade, motivo: "INATIVO" });
    } else if (!quantidadeValida(quantidade, produto.unidade)) {
      itensIndisponiveis.push({ produtoId, quantidade, motivo: "QUANTIDADE_INVALIDA" });
    } else {
      const subtotal = subtotalCentavos(preco, quantidade);
      const grupo = grupos.get(produto.produtor.id) ?? { produtor: produto.produtor, itens: [], total: 0n };
      grupos.set(produto.produtor.id, grupo);
      grupo.total += subtotal;
      grupo.itens.push({
        produtoId: produto.id,
        nome: produto.nome,
        tipo: produto.tipo,
        unidade: produto.unidade,
        preco,
        quantidade,
        subtotal: Number(subtotal) / 100,
      });
    }
  }

  const pedidos = [...grupos.values()].map(({ produtor, itens, total }) => {
    const mensagem = montarMensagem(nomeCliente, itens, Number(total) / 100);
    return {
      produtor: { id: produtor.id, nome: produtor.nome },
      itens,
      total: Number(total) / 100,
      mensagem,
      // api.whatsapp.com direto: o redirecionamento do wa.me corrompe emojis (😊 vira �).
      urlWhatsapp: `https://api.whatsapp.com/send?phone=55${produtor.telefone}&text=${encodeURIComponent(mensagem)}`,
    };
  });

  return { pedidos, itensIndisponiveis };
}

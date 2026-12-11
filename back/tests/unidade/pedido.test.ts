import { describe, expect, it } from "vitest";
import {
  formatarMoeda,
  formatarQuantidade,
  montarPedidos,
  quantidadeValida,
  somarItensRepetidos,
  subtotalCentavos,
} from "../../src/services/calculoPedidoService.js";
import type { ProdutoPedidoDbDto } from "../../src/dto/pedidoDto.js";

const MARIA = { id: "22222222-2222-4222-8222-222222222222", nome: "Maria da Silva", telefone: "89999123456", autorizado: true };
const JOSE = { id: "33333333-3333-4333-8333-333333333333", nome: "José Ferreira", telefone: "8932221100", autorizado: true };
const ANA = { id: "44444444-4444-4444-8444-444444444444", nome: "Ana", telefone: "89988776655", autorizado: false };

const banana: ProdutoPedidoDbDto = { id: "b0000000-0000-4000-8000-000000000001", nome: "Banana", tipo: "Banana Prata", unidade: "KG", preco: 5, situacao: "Ativo", produtor: MARIA };
const doce: ProdutoPedidoDbDto = { id: "b0000000-0000-4000-8000-000000000003", nome: "Doce de Buriti", tipo: "Doce de Buriti", unidade: "UN", preco: 8, situacao: "Ativo", produtor: MARIA };
const inativo: ProdutoPedidoDbDto = { id: "b0000000-0000-4000-8000-000000000005", nome: "Doce de Leite", tipo: "Caseiro", unidade: "UN", preco: 15, situacao: "Inativo", produtor: MARIA };
const alface: ProdutoPedidoDbDto = { id: "b0000000-0000-4000-8000-000000000006", nome: "Alface", tipo: "Alface Crespa", unidade: "UN", preco: 2.5, situacao: "Ativo", produtor: JOSE };
const mel: ProdutoPedidoDbDto = { id: "b0000000-0000-4000-8000-000000000013", nome: "Mel", tipo: "Jandaíra", unidade: "UN", preco: 35, situacao: "Ativo", produtor: ANA };

describe("RN08 — quantidades", () => {
  it("UN aceita apenas inteiros de 1 a 999", () => {
    expect(quantidadeValida(1, "UN")).toBe(true);
    expect(quantidadeValida(999, "UN")).toBe(true);
    expect(quantidadeValida(0, "UN")).toBe(false);
    expect(quantidadeValida(1.5, "UN")).toBe(false);
    expect(quantidadeValida(1000, "UN")).toBe(false);
    expect(quantidadeValida(-2, "UN")).toBe(false);
  });

  it("KG aceita até 3 casas decimais, maior que zero e até 999", () => {
    expect(quantidadeValida(0.5, "KG")).toBe(true);
    expect(quantidadeValida(0.125, "KG")).toBe(true);
    expect(quantidadeValida(999, "KG")).toBe(true);
    expect(quantidadeValida(0.1255, "KG")).toBe(false);
    expect(quantidadeValida(0, "KG")).toBe(false);
    expect(quantidadeValida(999.001, "KG")).toBe(false);
  });

  it("soma itens repetidos antes da validação", () => {
    const itens = somarItensRepetidos([
      { produtoId: banana.id, quantidade: 0.1 },
      { produtoId: alface.id, quantidade: 1 },
      { produtoId: banana.id, quantidade: 0.2 },
    ]);
    expect(itens).toEqual([
      { produtoId: banana.id, quantidade: 0.3 },
      { produtoId: alface.id, quantidade: 1 },
    ]);
  });
});

describe("cálculo em centavos", () => {
  it("calcula subtotais sem erro de ponto flutuante", () => {
    expect(subtotalCentavos(5, 2.5)).toBe(1250n);
    expect(subtotalCentavos(0.1, 3)).toBe(30n);
    expect(subtotalCentavos(9.9, 0.333)).toBe(330n); // 3,2967 → 3,30
    expect(subtotalCentavos(99_999_999.99, 999)).toBe(9_999_999_999n * 999n);
  });

  it("formata moeda e quantidade no padrão brasileiro", () => {
    expect(formatarMoeda(1234.56)).toBe("R$ 1.234,56");
    expect(formatarMoeda(5)).toBe("R$ 5,00");
    expect(formatarQuantidade(2.5)).toBe("2,5");
    expect(formatarQuantidade(3)).toBe("3");
    expect(formatarQuantidade(0.125)).toBe("0,125");
  });
});

describe("RF14 — montagem dos pedidos", () => {
  it("agrupa por produtor, recalcula com o preço do banco e gera a mensagem", () => {
    const resultado = montarPedidos(
      "João Pereira",
      [
        { produtoId: banana.id, quantidade: 2.5 },
        { produtoId: doce.id, quantidade: 3 },
        { produtoId: alface.id, quantidade: 2 },
      ],
      [banana, doce, alface],
    );

    expect(resultado.itensIndisponiveis).toEqual([]);
    expect(resultado.pedidos).toHaveLength(2);

    const [pedidoMaria, pedidoJose] = resultado.pedidos;
    expect(pedidoMaria!.produtor).toEqual({ id: MARIA.id, nome: MARIA.nome });
    expect(pedidoMaria!.total).toBe(36.5);
    expect(pedidoMaria!.itens.map((i) => i.subtotal)).toEqual([12.5, 24]);
    expect(pedidoJose!.total).toBe(5);

    expect(pedidoMaria!.mensagem).toBe(
      [
        "Olá! Tudo bem? 😊",
        "",
        "Gostaria de fazer um pedido:",
        "",
        "*Nome:* João Pereira",
        "",
        "━━━━━━━━━━━━━━",
        "*RESUMO DO PEDIDO*",
        "",
        "2,5 kg Banana ................. R$ 12,50",
        "3x Doce de Buriti ............. R$ 24,00",
        "",
        "━━━━━━━━━━━━━━",
        "*TOTAL: R$ 36,50*",
        "",
        "Como podemos combinar a entrega ou retirada e o pagamento?",
        "",
        "Obrigada pela atenção! 💚",
      ].join("\n"),
    );
    expect(pedidoMaria!.urlWhatsapp).toBe(
      `https://api.whatsapp.com/send?phone=5589999123456&text=${encodeURIComponent(pedidoMaria!.mensagem)}`,
    );
  });

  it("mostra quantidade fracionada em kg e subtotal arredondado na mensagem", () => {
    const tomate = { ...banana, nome: "Tomate", preco: 9.9 };
    const [pedido] = montarPedidos("Ana", [{ produtoId: tomate.id, quantidade: 0.333 }], [tomate]).pedidos;
    expect(pedido!.total).toBe(3.3);
    expect(pedido!.mensagem).toContain("0,333 kg Tomate ............... R$ 3,30");
    expect(pedido!.mensagem).toContain("*TOTAL: R$ 3,30*");
  });

  it("separa itens indisponíveis sem bloquear os demais", () => {
    const inexistente = "c0000000-0000-4000-8000-000000000099";
    const resultado = montarPedidos(
      "João",
      [
        { produtoId: banana.id, quantidade: 1 },
        { produtoId: inativo.id, quantidade: 1 },
        { produtoId: inexistente, quantidade: 1 },
        { produtoId: mel.id, quantidade: 1 },
        { produtoId: doce.id, quantidade: 1.5 },
      ],
      [banana, inativo, mel, doce],
    );

    expect(resultado.pedidos).toHaveLength(1);
    expect(resultado.itensIndisponiveis).toEqual([
      { produtoId: inativo.id, quantidade: 1, motivo: "INATIVO" },
      { produtoId: inexistente, quantidade: 1, motivo: "INEXISTENTE" },
      // produtor não autorizado é informado como INEXISTENTE
      { produtoId: mel.id, quantidade: 1, motivo: "INEXISTENTE" },
      { produtoId: doce.id, quantidade: 1.5, motivo: "QUANTIDADE_INVALIDA" },
    ]);
  });

  it("valida a quantidade somada dos itens repetidos", () => {
    const resultado = montarPedidos(
      "João",
      [
        { produtoId: doce.id, quantidade: 500 },
        { produtoId: doce.id, quantidade: 500 },
      ],
      [doce],
    );
    expect(resultado.pedidos).toHaveLength(0);
    expect(resultado.itensIndisponiveis).toEqual([
      { produtoId: doce.id, quantidade: 1000, motivo: "QUANTIDADE_INVALIDA" },
    ]);
  });
});

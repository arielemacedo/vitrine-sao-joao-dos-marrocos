import { describe, expect, it } from "vitest";
import {
  esquemaAtualizarProduto,
  esquemaCadastro,
  esquemaCriarProduto,
  esquemaFiltroVitrine,
  esquemaPedido,
} from "../../src/dto/esquemas.js";
import { CATEGORIA_POR_TIPO, CATEGORIAS, TIPOS } from "../../src/dto/produtoDto.js";

describe("esquemaCadastro (RF06)", () => {
  const base = {
    nome: "  Maria da Silva ",
    email: "Maria@Exemplo.ORG",
    senha: "senhaSegura1",
    telefone: "(89) 99912-3456",
  };

  it("normaliza telefone (RN09), e-mail em minúsculas e apara o nome", () => {
    const dados = esquemaCadastro.parse(base);
    expect(dados.telefone).toBe("89999123456");
    expect(dados.email).toBe("maria@exemplo.org");
    expect(dados.nome).toBe("Maria da Silva");
  });

  it("descarta admin, autorizado e id enviados no corpo (RN01)", () => {
    const dados = esquemaCadastro.parse({ ...base, admin: true, autorizado: true, id: "x" });
    expect(dados).not.toHaveProperty("admin");
    expect(dados).not.toHaveProperty("autorizado");
    expect(dados).not.toHaveProperty("id");
  });

  it("cadastro simplificado: bio e foto não são obrigatórias", () => {
    const resultado = esquemaCadastro.safeParse(base);
    expect(resultado.success).toBe(true);
    expect(resultado.data?.bio).toBeUndefined();
    // bio vazia vira null; foto enviada no corpo é descartada (começa com a foto padrão)
    const dados = esquemaCadastro.parse({ ...base, bio: "  ", foto: "https://x/y.png", fotoUrl: "z" });
    expect(dados.bio).toBeNull();
    expect(dados).not.toHaveProperty("foto");
    expect(dados).not.toHaveProperty("fotoUrl");
  });

  it("aceita bio opcional de até 500 caracteres", () => {
    expect(esquemaCadastro.parse({ ...base, bio: " Produzo doces. " }).bio).toBe("Produzo doces.");
    expect(esquemaCadastro.safeParse({ ...base, bio: "a".repeat(501) }).success).toBe(false);
  });

  it("rejeita senha curta ou longa demais (RN10) e telefone inválido", () => {
    expect(esquemaCadastro.safeParse({ ...base, senha: "1234567" }).success).toBe(false);
    expect(esquemaCadastro.safeParse({ ...base, senha: "a".repeat(73) }).success).toBe(false);
    expect(esquemaCadastro.safeParse({ ...base, telefone: "99912-3456" }).success).toBe(false);
  });
});

describe("esquemaCriarProduto (RN03)", () => {
  const base = { nome: "Banana Prata", tipo: "Banana", unidade: "kg" };

  it("converte preço com vírgula ou ponto vindo do multipart", () => {
    expect(esquemaCriarProduto.parse({ ...base, preco: "5,50" }).preco).toBe(5.5);
    expect(esquemaCriarProduto.parse({ ...base, preco: "5.50" }).preco).toBe(5.5);
    expect(esquemaCriarProduto.parse({ ...base, preco: 7 }).preco).toBe(7);
  });

  it("aplica situação padrão Ativo e normaliza unidade", () => {
    const dados = esquemaCriarProduto.parse({ ...base, preco: "5" });
    expect(dados.situacao).toBe("Ativo");
    expect(dados.unidade).toBe("KG");
  });

  it("rejeita preço zero, negativo ou com mais de 2 casas", () => {
    for (const preco of ["0", "-1", "5,555", 0, 1.234, "abc"]) {
      expect(esquemaCriarProduto.safeParse({ ...base, preco }).success, String(preco)).toBe(false);
    }
  });

  it("aceita tipo sem diferenciar maiúsculas, acentos nem hífen", () => {
    expect(esquemaCriarProduto.parse({ ...base, preco: 1, tipo: " maracuja " }).tipo).toBe("Maracujá");
    expect(esquemaCriarProduto.parse({ ...base, preco: 1, tipo: "CHEIRO VERDE" }).tipo).toBe("Cheiro-verde");
  });

  it("rejeita tipo fora da lista", () => {
    expect(esquemaCriarProduto.safeParse({ ...base, preco: 1, tipo: "Banana Prata" }).success).toBe(false);
    expect(esquemaCriarProduto.safeParse({ ...base, preco: 1, tipo: undefined }).success).toBe(false);
  });

  it("ignora categoria enviada no corpo (definida pelo tipo)", () => {
    expect(esquemaCriarProduto.parse({ ...base, preco: 1, categoria: "Doces" })).not.toHaveProperty("categoria");
  });

  it("todo tipo está ligado a uma categoria válida", () => {
    for (const tipo of TIPOS) expect(CATEGORIAS).toContain(CATEGORIA_POR_TIPO[tipo]);
    expect(CATEGORIA_POR_TIPO.Banana).toBe("Fruta");
  });

  it("ignora produtorId e id no corpo (RN04)", () => {
    const dados = esquemaCriarProduto.parse({ ...base, preco: 1, produtorId: "x", id: "y" });
    expect(dados).not.toHaveProperty("produtorId");
    expect(dados).not.toHaveProperty("id");
  });

  it("na edição, texto vazio limpa descrição e campos ausentes ficam indefinidos", () => {
    const dados = esquemaAtualizarProduto.parse({ descricao: "" });
    expect(dados.descricao).toBeNull();
    expect(dados.nome).toBeUndefined();
  });
});

describe("filtros e pedido", () => {
  it("valida os filtros da vitrine", () => {
    expect(esquemaFiltroVitrine.parse({ tipo: "feijao", categoria: "Cereais" })).toEqual({ tipo: "Feijão", categoria: "Cereais" });
    expect(esquemaFiltroVitrine.safeParse({ tipo: "Abóbora" }).success).toBe(false);
    expect(esquemaFiltroVitrine.safeParse({ categoria: "Carnes" }).success).toBe(false);
    expect(esquemaFiltroVitrine.safeParse({ produtorId: "nao-e-uuid" }).success).toBe(false);
  });

  it("exige nome do cliente (RN07) e de 1 a 100 itens", () => {
    const item = { produtoId: "b0000000-0000-4000-8000-000000000001", quantidade: 1 };
    expect(esquemaPedido.safeParse({ nomeCliente: " ", itens: [item] }).success).toBe(false);
    expect(esquemaPedido.safeParse({ nomeCliente: "João", itens: [] }).success).toBe(false);
    expect(esquemaPedido.safeParse({ nomeCliente: "João", itens: Array(101).fill(item) }).success).toBe(false);
    expect(esquemaPedido.parse({ nomeCliente: " João ", itens: [item] }).nomeCliente).toBe("João");
  });
});

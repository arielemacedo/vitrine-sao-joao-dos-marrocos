import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Request, Response } from "express";

const mocks = vi.hoisted(() => {
  const consulta = { select: vi.fn(), eq: vi.fn(), order: vi.fn(), range: vi.fn() };
  return { consulta, from: vi.fn() };
});
vi.mock("../../src/config/env.js", () => ({ env: {} }));
vi.mock("../../src/config/supabase.js", () => ({
  supabaseAdmin: { from: mocks.from }, supabasePublico: {},
  BUCKET_PRODUTORES: "produtores", BUCKET_PRODUTOS: "produtos",
  urlPublica: (bucket: string, path: string) => `https://storage.test/${bucket}/${path}`,
}));
vi.mock("../../src/services/imagemService.js", () => ({ enviarImagem: vi.fn(), removerImagem: vi.fn() }));
import { listarPublicos } from "../../src/services/produtorService.js";
import { listarProdutos } from "../../src/services/produtoService.js";
import * as vitrine from "../../src/services/vitrineService.js";

const produtor = { id: "produtor", nome: "Produtora Real", telefone: "86999999999", bio: null, foto_path: "padrao/perfil.webp", email: "nao-expor", admin: false, autorizado: true };
beforeEach(() => {
  vi.clearAllMocks();
  mocks.from.mockReturnValue(mocks.consulta);
  mocks.consulta.select.mockReturnValue(mocks.consulta);
  mocks.consulta.eq.mockReturnValue(mocks.consulta);
  mocks.consulta.order.mockReturnValue(mocks.consulta);
  mocks.consulta.range.mockReset().mockResolvedValue({ data: [], error: null });
});

describe("Diretório público", () => {
  it("filtra aprovados não administradores e retorna somente os campos públicos", async () => {
    mocks.consulta.range.mockResolvedValueOnce({ data: [produtor], error: null });
    const result = await listarPublicos();
    expect(mocks.consulta.eq).toHaveBeenCalledWith("autorizado", true);
    expect(mocks.consulta.eq).toHaveBeenCalledWith("admin", false);
    expect(mocks.consulta.select).toHaveBeenCalledWith("id, nome, telefone, bio, foto_path");
    expect(result).toEqual([{ id: produtor.id, nome: produtor.nome, telefone: produtor.telefone, bio: null, fotoUrl: "https://storage.test/produtores/padrao/perfil.webp" }]);
  });
  it("lista produtores sem depender de produtos cadastrados", async () => {
    mocks.consulta.range.mockResolvedValueOnce({ data: [produtor], error: null });
    const json = vi.fn();
    await vitrine.listarProdutores({} as Request, { json } as unknown as Response);
    expect(json).toHaveBeenCalledWith({ dados: [expect.objectContaining({ id: produtor.id })] });
    expect(mocks.from).toHaveBeenCalledTimes(1);
    expect(mocks.from).toHaveBeenCalledWith("produtores");
  });
  it("busca todas as páginas antes de devolver a lista", async () => {
    mocks.consulta.range.mockResolvedValueOnce({ data: Array(1000).fill(produtor), error: null }).mockResolvedValueOnce({ data: [produtor], error: null });
    expect(await listarPublicos()).toHaveLength(1001);
    expect(mocks.consulta.range.mock.calls).toEqual([[0,999],[1000,1999]]);
  });
  it("falha em uma página não devolve lista parcial como se estivesse completa", async () => {
    mocks.consulta.range.mockResolvedValueOnce({ data: Array(1000).fill(produtor), error: null }).mockResolvedValueOnce({ data: null, error: { message: "falha de teste" } });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try { await expect(listarPublicos()).rejects.toThrow(); } finally { log.mockRestore(); }
  });
});

describe("Catálogo público completo", () => {
  it("filtra ativos e produtores autorizados não administradores em todas as páginas", async () => {
    mocks.consulta.range.mockResolvedValueOnce({ data: Array(1000).fill({ id: "produto" }), error: null }).mockResolvedValueOnce({ data: [{ id: "ultimo" }], error: null });
    expect(await listarProdutos({ somentePublicos: true })).toHaveLength(1001);
    expect(mocks.consulta.eq).toHaveBeenCalledWith("situacao", "Ativo");
    expect(mocks.consulta.eq).toHaveBeenCalledWith("produtor.autorizado", true);
    expect(mocks.consulta.eq).toHaveBeenCalledWith("produtor.admin", false);
    expect(mocks.consulta.range.mock.calls).toEqual([[0,999],[1000,1999]]);
  });
});

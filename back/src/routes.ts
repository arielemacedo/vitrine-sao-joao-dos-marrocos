import { Router } from "express";
import {
  autenticar,
  exigirAdmin,
  exigirAutorizado,
} from "./middlewares/autenticacao.js";
import { uploadImagem } from "./middlewares/upload.js";
import * as adminService from "./services/adminService.js";
import * as authService from "./services/authService.js";
import * as pedidoService from "./services/pedidoService.js";
import * as produtoService from "./services/produtoService.js";
import * as produtorService from "./services/produtorService.js";
import * as saudeService from "./services/saudeService.js";
import * as vitrineService from "./services/vitrineService.js";

/** Todas as rotas da API (prefixo /api): middlewares → função do service. */
export const rotas = Router();

const produtorAutorizado = [autenticar, exigirAutorizado];
const somenteAdmin = [autenticar, exigirAdmin];

rotas.get("/saude", saudeService.verificar);

// Vitrine pública (RF01–RF05)
rotas.get("/categorias", vitrineService.listarCategorias);
rotas.get("/tipos", vitrineService.listarTipos);
rotas.get("/produtos", vitrineService.listarProdutos);
rotas.get("/produtos/:id", vitrineService.detalharProduto);
rotas.get("/produtores", vitrineService.listarProdutores);
rotas.get("/produtores/:id", vitrineService.detalharProdutor);
rotas.get("/produtores/:id/produtos", vitrineService.listarProdutosDoProdutor);

// Autenticação (RF06–RF09)
rotas.post("/auth/cadastro", authService.cadastrar);
rotas.post("/auth/login", authService.entrar);
rotas.post("/auth/renovar", authService.renovar);
rotas.post("/auth/logout", autenticar, authService.sair);

// Meu perfil (RF10). GET não exige autorização (tela "Aguardando aprovação").
rotas.get("/meu-perfil", autenticar, produtorService.obterPerfil);
rotas.patch(
  "/meu-perfil",
  ...produtorAutorizado,
  produtorService.atualizarPerfil,
);
rotas.put(
  "/meu-perfil/foto",
  ...produtorAutorizado,
  uploadImagem("foto"),
  produtorService.trocarFoto,
);
rotas.delete(
  "/meu-perfil/foto",
  ...produtorAutorizado,
  produtorService.removerFoto,
);
rotas.patch(
  "/meu-perfil/senha",
  ...produtorAutorizado,
  produtorService.trocarSenha,
);

// Meus produtos (RF11 e RF12)
rotas.get("/meus-produtos", ...produtorAutorizado, produtoService.listar);
rotas.get("/meus-produtos/:id", ...produtorAutorizado, produtoService.obter);
rotas.post(
  "/meus-produtos",
  ...produtorAutorizado,
  uploadImagem("imagem"),
  produtoService.criar,
);
rotas.patch(
  "/meus-produtos/:id",
  ...produtorAutorizado,
  uploadImagem("imagem"),
  produtoService.atualizar,
);
rotas.patch(
  "/meus-produtos/:id/situacao",
  ...produtorAutorizado,
  produtoService.alterarSituacao,
);
rotas.delete(
  "/meus-produtos/:id",
  ...produtorAutorizado,
  produtoService.remover,
);

// Administração (RF13)
rotas.get(
  "/admin/solicitacoes",
  ...somenteAdmin,
  adminService.listarSolicitacoes,
);
rotas.patch(
  "/admin/solicitacoes/:id/aprovar",
  ...somenteAdmin,
  adminService.aprovarSolicitacao,
);
rotas.delete(
  "/admin/solicitacoes/:id",
  ...somenteAdmin,
  adminService.rejeitarSolicitacao,
);
rotas.get("/admin/produtores", ...somenteAdmin, adminService.listarProdutores);
rotas.delete(
  "/admin/produtores/:id",
  ...somenteAdmin,
  adminService.excluirProdutor,
);

// Pedido via WhatsApp (RF14)
rotas.post("/pedidos/whatsapp", pedidoService.gerarPedidosWhatsapp);

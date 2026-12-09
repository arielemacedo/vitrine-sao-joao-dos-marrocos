import { z } from "zod";
import { CATEGORIAS, SITUACOES, TIPOS, UNIDADES } from "./produtoDto.js";

/**
 * Esquemas Zod que validam o corpo, os parâmetros e a query das requisições.
 * Os tipos de requisição (`*RequestDto`) são gerados a partir deles. Este
 * módulo não depende de variáveis de ambiente,
 * para poder ser usado nos testes de unidade.
 */

// ---------- Auxiliares ----------

/** RN09: remove espaços, parênteses, traços, pontos e o prefixo +55. */
export function normalizarTelefone(valor: unknown): unknown {
  if (typeof valor !== "string") return valor;
  let digitos = valor.replace(/[\s().\-]/g, "");
  if (digitos.startsWith("+55")) digitos = digitos.slice(3);
  return digitos;
}

/** Converte "" (comum em multipart) em null, e apara espaços. */
function textoOpcional(valor: unknown): unknown {
  if (typeof valor !== "string") return valor;
  const aparado = valor.trim();
  return aparado === "" ? null : aparado;
}

/**
 * Preço: aceita número (JSON) ou texto (multipart) com ponto ou vírgula decimal,
 * ex.: "5.50", "5,50", "1234,5". Máximo de 2 casas decimais e de 99.999.999,99.
 */
export function converterPreco(valor: unknown): unknown {
  if (typeof valor === "number") return valor;
  if (typeof valor !== "string") return valor;
  const texto = valor.trim();
  if (!/^\d{1,8}([.,]\d{1,2})?$/.test(texto)) return Number.NaN;
  return Number(texto.replace(",", "."));
}

/** Chave de comparação: sem acentos, minúsculas e hífen igual a espaço. */
function chaveTipo(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[\s-]+/g, " ")
    .trim();
}

/**
 * Tipo: aceita o valor sem diferenciar maiúsculas, acentos nem hífen
 * (ex.: "banana", "maracuja", "cheiro verde") e devolve o nome oficial da lista.
 */
export function normalizarTipo(valor: unknown): unknown {
  if (typeof valor !== "string") return valor;
  const chave = chaveTipo(valor);
  return TIPOS.find((tipo) => chaveTipo(tipo) === chave) ?? valor;
}

const temAteDuasCasas =(n: number) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;

export const uuid = z.uuid({ message: "Identificador inválido" });

export const esquemaId = z.object({ id: uuid });

// ---------- Campos ----------

const nomeProdutor = z
  .string({ message: "Obrigatório" })
  .trim()
  .min(2, "Deve ter entre 2 e 100 caracteres")
  .max(100, "Deve ter entre 2 e 100 caracteres");

const email = z
  .string({ message: "Obrigatório" })
  .trim()
  .toLowerCase()
  .pipe(z.email({ message: "E-mail inválido" }).max(254, "E-mail muito longo"));

const telefone = z.preprocess(
  normalizarTelefone,
  z
    .string({ message: "Obrigatório" })
    .regex(/^[0-9]{10,11}$/, "Informe DDD + número, com 10 ou 11 dígitos"),
);

/** RN10: 8 a 72 caracteres. */
export const senha = z
  .string({ message: "Obrigatório" })
  .min(8, "A senha deve ter no mínimo 8 caracteres")
  .max(72, "A senha deve ter no máximo 72 caracteres");

const bio = z.preprocess(
  textoOpcional,
  z.string().max(500, "Deve ter no máximo 500 caracteres").nullable().optional(),
);

const preco = z.preprocess(
  converterPreco,
  z
    .number({ message: "Informe um número válido, com até 2 casas decimais" })
    .finite("Informe um número válido")
    .gt(0, "Deve ser maior que zero")
    .max(99_999_999.99, "Deve ser no máximo 99.999.999,99")
    .refine(temAteDuasCasas, "Deve ter no máximo 2 casas decimais"),
);

// ---------- Autenticação (RF06 a RF08) ----------

/**
 * Cadastro simplificado: nome, e-mail, senha e telefone são obrigatórios.
 * A bio é opcional e não há foto (o produtor começa com a foto padrão);
 * depois de autorizado, ele pode adicionar foto e bio pelo perfil (RF10).
 */
export const esquemaCadastro = z.object({
  nome: nomeProdutor,
  email,
  senha,
  telefone,
  bio,
});

export const esquemaLogin = z.object({
  email: z.string({ message: "Obrigatório" }).trim().toLowerCase().min(1, "Obrigatório").max(254),
  senha: z.string({ message: "Obrigatório" }).min(1, "Obrigatório").max(72),
});

export const esquemaRenovar = z.object({
  tokenRenovacao: z.string({ message: "Obrigatório" }).min(1, "Obrigatório").max(2048),
});

// ---------- Perfil (RF10) ----------

export const esquemaAtualizarPerfil = z
  .object({
    nome: nomeProdutor.optional(),
    telefone: telefone.optional(),
    bio,
  })
  .refine((d) => d.nome !== undefined || d.telefone !== undefined || d.bio !== undefined, {
    message: "Informe ao menos um campo: nome, telefone ou bio",
    path: ["corpo"],
  });

export const esquemaTrocarSenha = z.object({
  senhaAtual: z.string({ message: "Obrigatório" }).min(1, "Obrigatório").max(72),
  novaSenha: senha,
});

// ---------- Produtos (RF11 e RF12) ----------

const camposProduto = {
  nome: z
    .string({ message: "Obrigatório" })
    .trim()
    .min(2, "Deve ter entre 2 e 100 caracteres")
    .max(100, "Deve ter entre 2 e 100 caracteres"),
  // A categoria não vem do corpo: é definida pelo backend a partir do tipo.
  tipo: z.preprocess(
    normalizarTipo,
    z.enum(TIPOS, { message: `Use um destes valores: ${TIPOS.join(", ")}` }),
  ),
  preco,
  unidade: z.preprocess(
    (v) => (typeof v === "string" ? v.trim().toUpperCase() : v),
    z.enum(UNIDADES, { message: "Use KG ou UN" }),
  ),
  descricao: z.preprocess(
    textoOpcional,
    z.string().max(500, "Deve ter no máximo 500 caracteres").nullable().optional(),
  ),
  situacao: z.enum(SITUACOES, { message: "Use Ativo ou Inativo" }),
};

export const esquemaCriarProduto = z.object({
  ...camposProduto,
  situacao: camposProduto.situacao.default("Ativo"),
});

export const esquemaAtualizarProduto = z.object({
  nome: camposProduto.nome.optional(),
  tipo: camposProduto.tipo.optional(),
  preco: camposProduto.preco.optional(),
  unidade: camposProduto.unidade.optional(),
  descricao: camposProduto.descricao,
  situacao: camposProduto.situacao.optional(),
});

export const esquemaSituacao = z.object({ situacao: camposProduto.situacao });

// ---------- Consultas (query string) ----------

export const esquemaFiltroVitrine = z.object({
  tipo: z.preprocess(normalizarTipo, z.enum(TIPOS, { message: "Tipo inválido" })).optional(),
  categoria: z.enum(CATEGORIAS, { message: "Categoria inválida" }).optional(),
  produtorId: uuid.optional(),
});

export const esquemaFiltroProdutosDoProdutor = esquemaFiltroVitrine.omit({ produtorId: true });

export const esquemaFiltroMeusProdutos = esquemaFiltroProdutosDoProdutor.extend({
  situacao: camposProduto.situacao.optional(),
});

// ---------- Pedido via WhatsApp (RF14) ----------

export const esquemaPedido = z.object({
  nomeCliente: z
    .string({ message: "Obrigatório" })
    .trim()
    .min(2, "Deve ter entre 2 e 80 caracteres")
    .max(80, "Deve ter entre 2 e 80 caracteres"),
  itens: z
    .array(
      z.object({
        produtoId: uuid,
        quantidade: z.number({ message: "Deve ser um número" }).finite("Deve ser um número"),
      }),
      { message: "Obrigatório" },
    )
    .min(1, "Envie de 1 a 100 itens")
    .max(100, "Envie de 1 a 100 itens"),
});

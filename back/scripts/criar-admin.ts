/**
 * Cria o primeiro administrador (seção 8.7).
 *
 * Uso: npm run criar-admin
 *
 * Os dados são lidos das variáveis ADMIN_NOME, ADMIN_EMAIL, ADMIN_TELEFONE e
 * ADMIN_SENHA ou, se ausentes, perguntados no terminal (a senha não aparece
 * na tela). Nunca são aceitos como argumentos de linha de comando, que ficam
 * no histórico do terminal.
 */
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { z } from "zod";
import { env } from "../src/config/env.js";
import { supabaseAdmin } from "../src/config/supabase.js";
import { esquemaCadastro } from "../src/dto/esquemas.js";

function perguntar(pergunta: string, oculto = false): Promise<string> {
  let silenciar = false;
  const saida = new Writable({
    write(chunk, _enc, cb) {
      if (!silenciar) process.stdout.write(chunk);
      cb();
    },
  });
  const rl = createInterface({ input: process.stdin, output: saida, terminal: true });
  return new Promise((resolve) => {
    rl.question(pergunta, (resposta) => {
      rl.close();
      if (oculto) process.stdout.write("\n");
      resolve(resposta.trim());
    });
    silenciar = oculto;
  });
}

async function main() {
  const dados = {
    nome: process.env.ADMIN_NOME || (await perguntar("Nome do administrador: ")),
    email: process.env.ADMIN_EMAIL || (await perguntar("E-mail: ")),
    telefone: process.env.ADMIN_TELEFONE || (await perguntar("Telefone (DDD + número): ")),
    senha: process.env.ADMIN_SENHA || (await perguntar("Senha (mín. 8 caracteres): ", true)),
  };

  const resultado = esquemaCadastro.safeParse(dados);
  if (!resultado.success) {
    console.error("✖ Dados inválidos:");
    for (const issue of resultado.error.issues) console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
    process.exit(1);
  }
  const { nome, email, telefone, senha } = resultado.data;

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password: senha,
    email_confirm: true,
  });
  if (error) {
    console.error(`✖ Não foi possível criar o usuário no Auth (${error.code ?? error.status}).`);
    process.exit(1);
  }

  const { error: erroInsercao } = await supabaseAdmin.from("produtores").insert({
    id: data.user.id,
    nome,
    email,
    telefone,
    foto_path: env.FOTO_PADRAO_PATH,
    admin: true,
    autorizado: true,
  });
  if (erroInsercao) {
    await supabaseAdmin.auth.admin.deleteUser(data.user.id);
    console.error(`✖ Não foi possível criar o perfil (${erroInsercao.code}). O usuário do Auth foi removido.`);
    process.exit(1);
  }

  console.log(`✔ Administrador criado: ${email} (id ${data.user.id})`);
}

main().catch((erro) => {
  console.error(`✖ ${erro instanceof z.ZodError ? "Dados inválidos" : String((erro as Error)?.message ?? erro)}`);
  process.exit(1);
});

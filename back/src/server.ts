import { criarApp } from "./app.js";
import { env } from "./config/env.js";

const app = criarApp();

const servidor = app.listen(env.PORT, () => {
  console.log(`API da Vitrine Rural ouvindo em http://localhost:${env.PORT}/api (${env.NODE_ENV})`);
});

function encerrar(sinal: string) {
  console.log(`Recebido ${sinal}, encerrando...`);
  servidor.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGINT", () => encerrar("SIGINT"));
process.on("SIGTERM", () => encerrar("SIGTERM"));

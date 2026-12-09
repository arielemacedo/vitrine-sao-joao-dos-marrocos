import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { rotaNaoEncontrada, tratarErros } from "./middlewares/tratamentoErros.js";
import { rotas } from "./routes.js";

export function criarApp() {
  const app = express();

  app.disable("x-powered-by");

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      allowedHeaders: ["Content-Type", "Authorization"],
      maxAge: 600,
    }),
  );
  app.use(express.json({ limit: "100kb" }));

  app.use("/api", rotas);
  app.use(rotaNaoEncontrada);
  app.use(tratarErros);

  return app;
}

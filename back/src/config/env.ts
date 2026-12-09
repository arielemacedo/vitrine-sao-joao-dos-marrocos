import "dotenv/config";
import { z } from "zod";

const esquemaEnv = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  NODE_ENV: z.enum(["development", "test", "production"]),
  CORS_ORIGIN: z
    .string()
    .min(1)
    .transform((valor) =>
      valor
        .split(",")
        .map((origem) => origem.trim())
        .filter(Boolean),
    ),
  SUPABASE_URL: z.url().transform((url) => url.replace(/\/+$/, "")),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
  SUPABASE_SECRET_KEY: z.string().min(20),
  UPLOAD_MAX_MB: z.coerce.number().positive().max(50).default(5),
  FOTO_PADRAO_PATH: z.string().min(1),
});

const resultado = esquemaEnv.safeParse(process.env);

if (!resultado.success) {
  // Mostra apenas o nome das variáveis com problema, nunca os valores.
  const problemas = resultado.error.issues
    .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  console.error(
    `Configuração inválida. Verifique o arquivo .env:\n${problemas}`,
  );
  process.exit(1);
}

export const env = resultado.data;
export type Env = typeof env;

import { createClient } from "@supabase/supabase-js";
import { env } from "./env.js";

const opcoesAuth = {
  persistSession: false,
  autoRefreshToken: false,
  detectSessionInUrl: false,
};

export const supabaseAdmin = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SECRET_KEY,
  { auth: opcoesAuth },
);

export const supabasePublico = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_PUBLISHABLE_KEY,
  { auth: opcoesAuth },
);

export const BUCKET_PRODUTOS = "produtos";
export const BUCKET_PRODUTORES = "produtores";

/** URL pública de um arquivo do Storage, a partir do caminho salvo no banco. */
export function urlPublica(bucket: string, caminho: string): string {
  return supabaseAdmin.storage.from(bucket).getPublicUrl(caminho).data
    .publicUrl;
}

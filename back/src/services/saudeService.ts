import type { Request, Response } from "express";
import { supabaseAdmin } from "../config/supabase.js";
import { erros } from "../utils/erros.js";

/** GET /saude — 200 quando a API e o Supabase respondem (RNF04). */
export async function verificar(_req: Request, res: Response) {
  const { error } = await supabaseAdmin
    .from("produtores")
    .select("id", { head: true })
    .limit(1)
    .abortSignal(AbortSignal.timeout(5000));

  if (error) {
    console.error("Verificação de saúde falhou:", error.message);
    throw erros.indisponivel();
  }
  res.json({ status: "ok", supabase: "ok", hora: new Date().toISOString() });
}

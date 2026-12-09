-- Privilégios: nenhum acesso para anon/authenticated -----------------
revoke all on table public.produtores from public, anon, authenticated;
revoke all on table public.produtos   from public, anon, authenticated;

-- O backend (service_role) precisa de acesso total.
grant select, insert, update, delete on table public.produtores to service_role;
grant select, insert, update, delete on table public.produtos   to service_role;

drop policy if exists "produtores: negar acesso via chave publica" on public.produtores;
create policy "produtores: negar acesso via chave publica"
  on public.produtores
  as restrictive
  for all
  to anon, authenticated
  using (false)
  with check (false);

drop policy if exists "produtos: negar acesso via chave publica" on public.produtos;
create policy "produtos: negar acesso via chave publica"
  on public.produtos
  as restrictive
  for all
  to anon, authenticated
  using (false)
  with check (false);


-- Storage: buckets públicos SÓ para leitura
-- Limite de tamanho = UPLOAD_MAX_MB (5 MB) e apenas JPEG, PNG e WebP.
-- Se mudar UPLOAD_MAX_MB no backend, ajuste file_size_limit aqui também.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('produtos',   'produtos',   true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('produtores', 'produtores', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- As imagens são servidas pela URL pública do bucket, que NÃO depende de
-- políticas. Por isso nenhuma política de select/insert/update/delete é
-- criada em storage.objects para anon/authenticated: listar, enviar,
-- alterar e apagar arquivos só é possível pelo backend (chave secreta).
-- A política RESTRICTIVE abaixo garante isso para os dois buckets mesmo
-- que outra política permissiva seja criada no futuro.
drop policy if exists "vitrine: negar escrita e listagem via chave publica" on storage.objects;
create policy "vitrine: negar escrita e listagem via chave publica"
  on storage.objects
  as restrictive
  for all
  to anon, authenticated
  using (bucket_id not in ('produtos', 'produtores'))
  with check (bucket_id not in ('produtos', 'produtores'));
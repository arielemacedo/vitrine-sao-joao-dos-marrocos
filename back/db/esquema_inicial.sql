create table if not exists public.produtores (
  id         uuid primary key references auth.users(id) on delete cascade,
  nome       text not null,
  email      text not null unique,
  telefone   text not null,
  bio        text,
  foto_path  text not null,
  admin      boolean not null default false,
  autorizado boolean not null default false,
  criado_em  timestamptz not null default now()
);

-- Produtos
create table if not exists public.produtos (
  id          uuid primary key default gen_random_uuid(),
  produtor_id uuid not null references public.produtores(id) on delete cascade,
  nome        text not null,
  tipo        text not null,
  categoria   text not null,
  preco       numeric(10,2) not null,
  unidade     text not null,
  descricao   text,
  imagem_path text not null,
  situacao    text not null default 'Ativo',
  criado_em   timestamptz not null default now()
);

alter table public.produtores enable row level security;
alter table public.produtos   enable row level security;
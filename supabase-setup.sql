-- AURA BELLA: catálogo de produtos e permissões seguras
-- Execute no SQL Editor do Supabase. Não coloque service_role no site.

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price numeric(10,2) not null check (price > 0),
  category text,
  image_url text,
  stock integer not null default 0 check (stock >= 0),
  featured boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.products enable row level security;

drop policy if exists "Produtos ativos visíveis publicamente" on public.products;
create policy "Produtos ativos visíveis publicamente"
on public.products for select
to anon, authenticated
using (active = true or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Administradores podem inserir produtos" on public.products;
create policy "Administradores podem inserir produtos"
on public.products for insert
to authenticated
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Administradores podem atualizar produtos" on public.products;
create policy "Administradores podem atualizar produtos"
on public.products for update
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Administradores podem excluir produtos" on public.products;
create policy "Administradores podem excluir produtos"
on public.products for delete
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif'];

drop policy if exists "Fotos de produtos são públicas" on storage.objects;
create policy "Fotos de produtos são públicas"
on storage.objects for select
to public
using (bucket_id = 'products');

drop policy if exists "Admin envia fotos de produtos" on storage.objects;
create policy "Admin envia fotos de produtos"
on storage.objects for insert
to authenticated
with check (bucket_id = 'products' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admin atualiza fotos de produtos" on storage.objects;
create policy "Admin atualiza fotos de produtos"
on storage.objects for update
to authenticated
using (bucket_id = 'products' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check (bucket_id = 'products' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admin exclui fotos de produtos" on storage.objects;
create policy "Admin exclui fotos de produtos"
on storage.objects for delete
to authenticated
using (bucket_id = 'products' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Depois que seu pai entrar pelo Google pelo menos uma vez, substitua o e-mail abaixo
-- pelo e-mail Google dele e execute esta atualização separadamente:
-- update auth.users
-- set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
-- where email = 'EMAIL_GOOGLE_DO_SEU_PAI';
--
-- Após atribuir a função, ele deve sair e entrar novamente para renovar o token.

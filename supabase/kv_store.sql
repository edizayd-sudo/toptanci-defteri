-- Toptancı Defteri — yeni Supabase projesinde SQL Editor'da bir kez çalıştırın.
-- Uygulama tek tabloya anahtar/değer olarak yazar (id = anahtar, value = JSON metni).

create table if not exists public.kv_store (
  id          text primary key,
  value       text not null,
  updated_at  timestamptz not null default now()
);

create index if not exists kv_store_updated_at_idx on public.kv_store (updated_at);

-- Uygulama tarayıcıdan "publishable/anon" anahtarla bağlanıyor; bu yüzden RLS açık,
-- ama anon rolüne bu tabloda okuma/yazma izni veriliyor (perakende sürümle aynı model).
alter table public.kv_store enable row level security;

drop policy if exists "kv_store anon select" on public.kv_store;
drop policy if exists "kv_store anon insert" on public.kv_store;
drop policy if exists "kv_store anon update" on public.kv_store;
drop policy if exists "kv_store anon delete" on public.kv_store;

create policy "kv_store anon select" on public.kv_store for select to anon, authenticated using (true);
create policy "kv_store anon insert" on public.kv_store for insert to anon, authenticated with check (true);
create policy "kv_store anon update" on public.kv_store for update to anon, authenticated using (true) with check (true);
create policy "kv_store anon delete" on public.kv_store for delete to anon, authenticated using (true);

grant select, insert, update, delete on public.kv_store to anon, authenticated;

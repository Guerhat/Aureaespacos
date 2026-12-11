-- Áurea Espaços: perfis dos profissionais, com segurança por linha (RLS).
-- Rode uma vez no Supabase: Dashboard -> SQL Editor -> New query -> colar -> Run.

-- 1) Tipos ---------------------------------------------------------------
create type public.status_conta as enum (
  'aguardando_email',      -- cadastrou, ainda não digitou o código
  'aguardando_aprovacao',  -- e-mail verificado; admin confere o registro no conselho
  'aprovada',              -- pode reservar e pagar
  'recusada'               -- admin não conseguiu validar o registro
);

create type public.papel as enum ('profissional', 'admin');

-- 2) Tabela --------------------------------------------------------------
create table public.perfis (
  id              uuid primary key references auth.users (id) on delete cascade,
  nome            text not null check (char_length(nome) between 3 and 150),
  nascimento      date not null check (nascimento <= current_date - interval '18 years'
                                       and nascimento >= current_date - interval '110 years'),
  documento       text not null unique check (documento ~ '^[0-9A-Z]{11}$|^[0-9A-Z]{14}$'),
  tipo_documento  text not null check (tipo_documento in ('CPF', 'CNPJ')),
  profissao       text not null check (profissao ~ '^[a-z_]{2,40}$'),
  registro        text check (registro is null or char_length(registro) between 1 and 30),
  registro_uf     char(2) check (registro_uf is null or registro_uf ~ '^[A-Z]{2}$'),
  email           text not null,
  telefone        text not null check (telefone ~ '^[0-9]{10,11}$'),
  papel           public.papel not null default 'profissional',
  status          public.status_conta not null default 'aguardando_email',
  aprovado_em     timestamptz,
  aprovado_por    uuid references auth.users (id),
  criado_em       timestamptz not null default now()
);

comment on table public.perfis is 'Um perfil por usuário do Supabase Auth. Criado automaticamente no cadastro.';

-- 3) Quem é admin? (security definer evita recursão nas políticas) ------
create or replace function public.eh_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.perfis
    where id = (select auth.uid()) and papel = 'admin'
  );
$$;

revoke all on function public.eh_admin() from public, anon;
grant execute on function public.eh_admin() to authenticated;

-- 4) RLS -----------------------------------------------------------------
alter table public.perfis enable row level security;

-- Ninguém anônimo lê ou altera nada.
revoke all on public.perfis from anon;
revoke all on public.perfis from authenticated;

-- Usuário logado: lê só o próprio perfil. Admin: lê todos.
grant select on public.perfis to authenticated;
create policy "ler o próprio perfil ou admin lê todos"
  on public.perfis for select
  to authenticated
  using (id = (select auth.uid()) or (select public.eh_admin()));

-- Só o admin altera, e só as colunas de aprovação.
-- (O profissional não consegue mudar o próprio status nem virar admin.)
grant update (status, aprovado_em, aprovado_por) on public.perfis to authenticated;
create policy "admin aprova ou recusa"
  on public.perfis for update
  to authenticated
  using ((select public.eh_admin()))
  with check ((select public.eh_admin()));

-- Não há política de insert/delete: o perfil é criado pelo gatilho abaixo
-- e apagado junto com o usuário.

-- 5) Criar o perfil automaticamente no cadastro -------------------------
-- Os dados vêm de signUp({ options: { data: {...} } }). O papel é SEMPRE
-- 'profissional' e o status SEMPRE 'aguardando_email', venha o que vier.
create or replace function public.criar_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  doc text := upper(regexp_replace(coalesce(m ->> 'documento', ''), '[^0-9A-Za-z]', '', 'g'));
begin
  insert into public.perfis (
    id, nome, nascimento, documento, tipo_documento, profissao,
    registro, registro_uf, email, telefone
  ) values (
    new.id,
    trim(m ->> 'nome'),
    (m ->> 'nascimento')::date,
    doc,
    case when char_length(doc) = 11 then 'CPF' else 'CNPJ' end,
    m ->> 'profissao',
    nullif(trim(m ->> 'registro'), ''),
    nullif(upper(trim(m ->> 'registro_uf')), ''),
    new.email,
    regexp_replace(coalesce(m ->> 'telefone', ''), '\D', '', 'g')
  );
  return new;
end;
$$;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil();

-- 6) E-mail confirmado -> conta vai para aprovação ----------------------
create or replace function public.email_confirmado()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    update public.perfis
      set status = 'aguardando_aprovacao'
      where id = new.id and status = 'aguardando_email';
  end if;
  return new;
end;
$$;

create trigger ao_confirmar_email
  after update of email_confirmed_at on auth.users
  for each row execute function public.email_confirmado();

-- Funções de gatilho não devem ser chamadas pela API.
revoke all on function public.criar_perfil() from public, anon, authenticated;
revoke all on function public.email_confirmado() from public, anon, authenticated;

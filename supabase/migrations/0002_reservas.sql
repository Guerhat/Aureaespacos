-- Áurea Espaços: salas, horário de funcionamento e reservas, com RLS.
-- Rode depois do 0001_perfis.sql: Dashboard -> SQL Editor -> New query -> colar -> Run.
--
-- Regras:
--  * Qualquer usuário logado (mesmo sem aprovação) vê as salas e os horários ocupados,
--    mas NÃO vê quem reservou (privacidade entre profissionais).
--  * Só conta aprovada reserva. Reserva em blocos de 1 hora, dentro do horário de
--    funcionamento, no futuro e até 60 dias à frente.
--  * Cancelamento grátis até 24 horas antes do início.
--  * Duas reservas nunca se sobrepõem na mesma sala (garantido pelo banco).
--  * Horários no fuso de São Paulo.

create extension if not exists btree_gist with schema extensions;

-- 1) Salas ----------------------------------------------------------------
create table public.salas (
  id                   uuid primary key default gen_random_uuid(),
  nome                 text not null unique check (char_length(nome) between 1 and 60),
  descricao            text not null default '' check (char_length(descricao) <= 300),
  preco_hora_centavos  integer not null default 0 check (preco_hora_centavos >= 0),
  ativa                boolean not null default true,
  ordem                smallint not null default 0,
  criado_em            timestamptz not null default now()
);

comment on table public.salas is 'Salas disponíveis para reserva. Preço em centavos de real.';

-- 2) Horário de funcionamento (vale para todas as salas) -----------------
-- dia_semana: 0 = domingo ... 6 = sábado. Dia sem linha = fechado.
create table public.funcionamento (
  dia_semana  smallint primary key check (dia_semana between 0 and 6),
  abre        time not null,
  fecha       time not null,
  check (abre < fecha)
);

-- 3) Reservas -------------------------------------------------------------
create type public.status_reserva as enum ('confirmada', 'cancelada');

create table public.reservas (
  id               uuid primary key default gen_random_uuid(),
  sala_id          uuid not null references public.salas (id),
  profissional_id  uuid not null references public.perfis (id) on delete cascade,
  inicio           timestamptz not null,
  fim              timestamptz not null,
  status           public.status_reserva not null default 'confirmada',
  preco_centavos   integer not null check (preco_centavos >= 0),
  criado_em        timestamptz not null default now(),
  cancelado_em     timestamptz,
  check (fim > inicio),
  -- Mesma sala, horários que se cruzam, nenhuma cancelada: proibido.
  constraint reservas_sem_conflito exclude using gist (
    sala_id with =,
    tstzrange(inicio, fim, '[)') with &&
  ) where (status <> 'cancelada')
);

create index reservas_profissional_idx on public.reservas (profissional_id, inicio);

-- 4) RLS ------------------------------------------------------------------
alter table public.salas enable row level security;
alter table public.funcionamento enable row level security;
alter table public.reservas enable row level security;

revoke all on public.salas, public.funcionamento, public.reservas from anon, authenticated;

-- Salas e funcionamento: logado lê; só admin altera.
grant select on public.salas, public.funcionamento to authenticated;
grant insert, update, delete on public.salas, public.funcionamento to authenticated;

create policy "logado lê salas" on public.salas
  for select to authenticated using (ativa or (select public.eh_admin()));
create policy "admin altera salas" on public.salas
  for all to authenticated
  using ((select public.eh_admin())) with check ((select public.eh_admin()));

create policy "logado lê funcionamento" on public.funcionamento
  for select to authenticated using (true);
create policy "admin altera funcionamento" on public.funcionamento
  for all to authenticated
  using ((select public.eh_admin())) with check ((select public.eh_admin()));

-- Reservas: cada um lê só as suas; admin lê todas.
-- Criar e cancelar só pelas funções reservar() e cancelar_reserva() abaixo.
grant select on public.reservas to authenticated;
create policy "ler as próprias reservas ou admin lê todas" on public.reservas
  for select to authenticated
  using (profissional_id = (select auth.uid()) or (select public.eh_admin()));

-- 5) Horários ocupados, sem dizer de quem ---------------------------------
create or replace function public.horarios_ocupados(de timestamptz, ate timestamptz)
returns table (sala_id uuid, inicio timestamptz, fim timestamptz, minha boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select r.sala_id, r.inicio, r.fim, r.profissional_id = (select auth.uid())
  from public.reservas r
  where r.status = 'confirmada'
    and r.inicio < ate
    and r.fim > de
    and ate - de <= interval '62 days'
    and (select auth.uid()) is not null;
$$;

-- 6) Reservar -------------------------------------------------------------
create or replace function public.reservar(p_sala uuid, p_inicio timestamptz, p_horas integer)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid     uuid := (select auth.uid());
  v_status  public.status_conta;
  v_sala    public.salas%rowtype;
  v_local   timestamp := p_inicio at time zone 'America/Sao_Paulo';
  v_fim     timestamptz;
  v_func    public.funcionamento%rowtype;
  v_id      uuid;
begin
  if v_uid is null then
    raise exception 'Faça login para reservar.' using errcode = 'P0001';
  end if;

  select status into v_status from public.perfis where id = v_uid;
  if v_status is distinct from 'aprovada' then
    raise exception 'Sua conta ainda não foi aprovada.' using errcode = 'P0001';
  end if;

  select * into v_sala from public.salas where id = p_sala and ativa;
  if not found then
    raise exception 'Sala não encontrada.' using errcode = 'P0001';
  end if;

  if p_horas is null or p_horas < 1 or p_horas > 12 then
    raise exception 'Escolha de 1 a 12 horas.' using errcode = 'P0001';
  end if;

  if date_trunc('hour', v_local) <> v_local then
    raise exception 'As reservas começam sempre em hora cheia.' using errcode = 'P0001';
  end if;

  if p_inicio <= now() then
    raise exception 'Esse horário já passou.' using errcode = 'P0001';
  end if;

  if p_inicio > now() + interval '60 days' then
    raise exception 'Só é possível reservar até 60 dias à frente.' using errcode = 'P0001';
  end if;

  v_fim := p_inicio + make_interval(hours => p_horas);

  select * into v_func from public.funcionamento
    where dia_semana = extract(dow from v_local);
  if not found
     or v_local::time < v_func.abre
     or v_local + make_interval(hours => p_horas) > v_local::date + v_func.fecha then
    raise exception 'Fora do horário de funcionamento.' using errcode = 'P0001';
  end if;

  begin
    insert into public.reservas (sala_id, profissional_id, inicio, fim, preco_centavos)
    values (p_sala, v_uid, p_inicio, v_fim, v_sala.preco_hora_centavos * p_horas)
    returning id into v_id;
  exception when exclusion_violation then
    raise exception 'Esse horário acabou de ser reservado. Escolha outro.' using errcode = 'P0001';
  end;

  return v_id;
end;
$$;

-- 7) Cancelar -------------------------------------------------------------
create or replace function public.cancelar_reserva(p_reserva uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := (select auth.uid());
  v_r    public.reservas%rowtype;
begin
  select * into v_r from public.reservas
    where id = p_reserva and status = 'confirmada'
    for update;
  if not found or (v_r.profissional_id <> v_uid and not public.eh_admin()) then
    raise exception 'Reserva não encontrada.' using errcode = 'P0001';
  end if;

  -- Admin pode cancelar a qualquer momento; o profissional, até 24 h antes.
  if not public.eh_admin() and v_r.inicio - now() < interval '24 hours' then
    raise exception 'Só dá para cancelar pelo site até 24 horas antes. Fale com a administração.'
      using errcode = 'P0001';
  end if;

  update public.reservas
    set status = 'cancelada', cancelado_em = now()
    where id = p_reserva;
end;
$$;

revoke all on function public.horarios_ocupados(timestamptz, timestamptz) from public, anon;
revoke all on function public.reservar(uuid, timestamptz, integer) from public, anon;
revoke all on function public.cancelar_reserva(uuid) from public, anon;
grant execute on function public.horarios_ocupados(timestamptz, timestamptz) to authenticated;
grant execute on function public.reservar(uuid, timestamptz, integer) to authenticated;
grant execute on function public.cancelar_reserva(uuid) to authenticated;

-- 8) Valores iniciais (provisórios; o admin pode mudar) ------------------
insert into public.salas (nome, descricao, preco_hora_centavos, ordem) values
  ('Sala 1', 'Consultório com divã e poltronas', 5000, 1),
  ('Sala 2', 'Sala ampla para terapia em grupo', 7000, 2),
  ('Sala 3', 'Consultório infantil com brinquedoteca', 5000, 3);

insert into public.funcionamento (dia_semana, abre, fecha) values
  (1, '07:00', '21:00'),
  (2, '07:00', '21:00'),
  (3, '07:00', '21:00'),
  (4, '07:00', '21:00'),
  (5, '07:00', '21:00'),
  (6, '08:00', '14:00');

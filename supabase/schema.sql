-- ============================================================================
-- Brisa do Sol Açaí — Banco de Dados em Nuvem (Supabase / PostgreSQL)
-- Instruções:
--   1. Crie um projeto gratuito em https://supabase.com
--   2. Abra o menu "SQL Editor" -> "New query"
--   3. Cole todo este arquivo e clique em "Run"
--   4. Copie a "Project URL" e a "Publishable / anon key" para js/cloud-config.js
-- ============================================================================

-- Sequência automática para códigos de pedido (#BS-1001, #BS-1002...)
create sequence if not exists public.brisa_order_seq start with 1001 increment by 1;

-- 1. Configurações da loja (PIN do lojista)
create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  admin_pin text not null default '1234',
  updated_at timestamptz not null default now()
);

insert into public.store_settings (id, admin_pin)
values (1, '1234')
on conflict (id) do nothing;

-- 2. Contas dos clientes (identificadas pelo telefone)
create table if not exists public.accounts (
  phone text primary key,
  name text not null,
  address text not null default '',
  neighborhood text not null default '',
  reference text not null default '',
  favorites jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Pedidos registrados
create table if not exists public.orders (
  id text primary key,
  phone text not null references public.accounts(phone) on update cascade,
  customer_name text not null,
  mode text not null default 'delivery' check (mode in ('delivery', 'retirada')),
  address text not null default '',
  neighborhood text not null default '',
  reference text not null default '',
  payment text not null default 'Pix',
  change_for text not null default '',
  notes text not null default '',
  items jsonb not null default '[]'::jsonb,
  subtotal numeric(10, 2) not null default 0,
  status text not null default 'enviado' check (status in ('enviado', 'preparando', 'saiu', 'concluido', 'cancelado')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_brisa_orders_phone_created on public.orders (phone, created_at desc);
create index if not exists idx_brisa_orders_created on public.orders (created_at desc);

-- ============================================================================
-- Segurança: Row Level Security (RLS) ativado em todas as tabelas.
-- Nenhuma leitura ou escrita direta é exposta ao público (anon);
-- todo acesso passa exclusivamente pelas funções RPC validadas abaixo.
-- ============================================================================
alter table public.store_settings enable row level security;
alter table public.accounts enable row level security;
alter table public.orders enable row level security;

-- Helpers internos de serialização JSON
create or replace function public._brisa_account_json(a public.accounts)
returns jsonb
language sql
immutable
as $$
  select jsonb_build_object(
    'phone', a.phone,
    'name', a.name,
    'address', a.address,
    'neighborhood', a.neighborhood,
    'reference', a.reference,
    'favorites', coalesce(a.favorites, '[]'::jsonb),
    'createdAt', a.created_at,
    'updatedAt', a.updated_at
  );
$$;

create or replace function public._brisa_order_json(o public.orders)
returns jsonb
language sql
immutable
as $$
  select jsonb_build_object(
    'id', o.id,
    'phone', o.phone,
    'customerName', o.customer_name,
    'mode', o.mode,
    'address', o.address,
    'neighborhood', o.neighborhood,
    'reference', o.reference,
    'payment', o.payment,
    'changeFor', o.change_for,
    'notes', o.notes,
    'items', coalesce(o.items, '[]'::jsonb),
    'subtotal', (o.subtotal)::float8,
    'status', o.status,
    'createdAt', o.created_at,
    'updatedAt', o.updated_at
  );
$$;

-- ============================================================================
-- RPC 1: Cadastrar ou atualizar conta do cliente por telefone
-- ============================================================================
create or replace function public.brisa_register_account(
  p_phone text,
  p_name text,
  p_address text default null,
  p_neighborhood text default null,
  p_reference text default null,
  p_favorites jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_phone text := left(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 11);
  v_name text := btrim(coalesce(p_name, ''));
  v_existing public.accounts;
  v_acc public.accounts;
  v_is_existing boolean := false;
  v_orders jsonb;
begin
  if char_length(v_name) < 2 then
    raise exception 'Informe seu nome completo (pelo menos 2 letras).';
  end if;
  if char_length(v_phone) < 10 then
    raise exception 'Informe um número de telefone válido com DDD (10 ou 11 dígitos).';
  end if;

  select * into v_existing from public.accounts where phone = v_phone;
  v_is_existing := found;

  insert into public.accounts (phone, name, address, neighborhood, reference, favorites, created_at, updated_at)
  values (
    v_phone,
    v_name,
    coalesce(btrim(p_address), ''),
    coalesce(btrim(p_neighborhood), ''),
    coalesce(btrim(p_reference), ''),
    coalesce(p_favorites, '[]'::jsonb),
    now(),
    now()
  )
  on conflict (phone) do update set
    name = excluded.name,
    address = case when p_address is not null then btrim(p_address) else public.accounts.address end,
    neighborhood = case when p_neighborhood is not null then btrim(p_neighborhood) else public.accounts.neighborhood end,
    reference = case when p_reference is not null then btrim(p_reference) else public.accounts.reference end,
    favorites = case when p_favorites is not null then p_favorites else public.accounts.favorites end,
    updated_at = now()
  returning * into v_acc;

  select coalesce(jsonb_agg(public._brisa_order_json(o) order by o.created_at desc), '[]'::jsonb)
  into v_orders
  from public.orders o
  where o.phone = v_phone;

  return jsonb_build_object(
    'account', public._brisa_account_json(v_acc),
    'orders', v_orders,
    'isExisting', v_is_existing
  );
end;
$$;

-- ============================================================================
-- RPC 2: Consultar conta e pedidos de um telefone específico
-- ============================================================================
create or replace function public.brisa_get_account(p_phone text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_phone text := left(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 11);
  v_acc public.accounts;
  v_orders jsonb;
begin
  if char_length(v_phone) < 10 then
    return jsonb_build_object('found', false, 'error', 'Telefone inválido.');
  end if;

  select * into v_acc from public.accounts where phone = v_phone;
  if not found then
    return jsonb_build_object('found', false, 'error', 'Nenhuma conta encontrada com este telefone.');
  end if;

  select coalesce(jsonb_agg(public._brisa_order_json(o) order by o.created_at desc), '[]'::jsonb)
  into v_orders
  from public.orders o
  where o.phone = v_phone;

  return jsonb_build_object(
    'found', true,
    'account', public._brisa_account_json(v_acc),
    'orders', v_orders
  );
end;
$$;

-- ============================================================================
-- RPC 3: Salvar favoritos da conta
-- ============================================================================
create or replace function public.brisa_update_favorites(p_phone text, p_favorites jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_phone text := left(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 11);
begin
  update public.accounts
  set favorites = coalesce(p_favorites, '[]'::jsonb),
      updated_at = now()
  where phone = v_phone;

  return jsonb_build_object('ok', true, 'favorites', coalesce(p_favorites, '[]'::jsonb));
end;
$$;

-- ============================================================================
-- RPC 4: Registrar novo pedido vinculado à conta do cliente
-- ============================================================================
create or replace function public.brisa_create_order(
  p_phone text,
  p_customer_name text,
  p_mode text,
  p_address text,
  p_neighborhood text,
  p_reference text,
  p_payment text,
  p_change_for text,
  p_notes text,
  p_save_address boolean,
  p_items jsonb,
  p_subtotal numeric
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_phone text := left(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 11);
  v_name text := btrim(coalesce(p_customer_name, ''));
  v_mode text := case when p_mode = 'retirada' then 'retirada' else 'delivery' end;
  v_order_id text;
  v_acc public.accounts;
  v_order public.orders;
  v_orders jsonb;
begin
  if char_length(v_name) < 2 then
    raise exception 'Informe seu nome para registrar o pedido.';
  end if;
  if char_length(v_phone) < 10 then
    raise exception 'Informe seu telefone com DDD para vincular à conta.';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Seu carrinho está vazio.';
  end if;

  insert into public.accounts (phone, name, address, neighborhood, reference, created_at, updated_at)
  values (
    v_phone,
    v_name,
    case when p_save_address then btrim(coalesce(p_address, '')) else '' end,
    case when p_save_address then btrim(coalesce(p_neighborhood, '')) else '' end,
    case when p_save_address then btrim(coalesce(p_reference, '')) else '' end,
    now(),
    now()
  )
  on conflict (phone) do update set
    name = excluded.name,
    address = case when p_save_address and btrim(coalesce(p_address, '')) <> '' then btrim(p_address) else public.accounts.address end,
    neighborhood = case when p_save_address and btrim(coalesce(p_neighborhood, '')) <> '' then btrim(p_neighborhood) else public.accounts.neighborhood end,
    reference = case when p_save_address and btrim(coalesce(p_reference, '')) <> '' then btrim(p_reference) else public.accounts.reference end,
    updated_at = now()
  returning * into v_acc;

  v_order_id := 'BS-' || nextval('public.brisa_order_seq')::text;

  insert into public.orders (
    id, phone, customer_name, mode, address, neighborhood, reference,
    payment, change_for, notes, items, subtotal, status, created_at, updated_at
  )
  values (
    v_order_id,
    v_phone,
    v_name,
    v_mode,
    btrim(coalesce(p_address, '')),
    btrim(coalesce(p_neighborhood, '')),
    btrim(coalesce(p_reference, '')),
    coalesce(nullif(btrim(p_payment), ''), 'Pix'),
    btrim(coalesce(p_change_for, '')),
    btrim(coalesce(p_notes, '')),
    p_items,
    coalesce(p_subtotal, 0),
    'enviado',
    now(),
    now()
  )
  returning * into v_order;

  select coalesce(jsonb_agg(public._brisa_order_json(o) order by o.created_at desc), '[]'::jsonb)
  into v_orders
  from public.orders o
  where o.phone = v_phone;

  return jsonb_build_object(
    'order', public._brisa_order_json(v_order),
    'account', public._brisa_account_json(v_acc),
    'orders', v_orders
  );
end;
$$;

-- ============================================================================
-- RPC 5: Cliente marca seu próprio pedido como concluído (recebido)
-- ============================================================================
create or replace function public.brisa_customer_mark_received(p_phone text, p_order_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_phone text := left(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 11);
  v_order public.orders;
begin
  update public.orders
  set status = 'concluido',
      updated_at = now()
  where id = p_order_id
    and phone = v_phone
    and status <> 'cancelado'
  returning * into v_order;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Pedido não encontrado.');
  end if;

  return jsonb_build_object('ok', true, 'order', public._brisa_order_json(v_order));
end;
$$;

-- ============================================================================
-- RPC 6 (Lojista): Listar todos os pedidos e clientes (valida PIN no servidor)
-- ============================================================================
create or replace function public.brisa_admin_overview(p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pin text;
  v_orders jsonb;
  v_accounts jsonb;
begin
  select admin_pin into v_pin from public.store_settings where id = 1;
  if coalesce(p_pin, '') <> coalesce(v_pin, '1234') then
    return jsonb_build_object('authorized', false, 'error', 'PIN do lojista incorreto.');
  end if;

  select coalesce(jsonb_agg(public._brisa_order_json(o) order by o.created_at desc), '[]'::jsonb)
  into v_orders
  from public.orders o;

  select coalesce(jsonb_agg(public._brisa_account_json(a) order by a.created_at desc), '[]'::jsonb)
  into v_accounts
  from public.accounts a;

  return jsonb_build_object(
    'authorized', true,
    'orders', v_orders,
    'accounts', v_accounts
  );
end;
$$;

-- ============================================================================
-- RPC 7 (Lojista): Atualizar status do pedido (valida PIN)
-- ============================================================================
create or replace function public.brisa_admin_update_order_status(
  p_pin text,
  p_order_id text,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pin text;
  v_order public.orders;
begin
  select admin_pin into v_pin from public.store_settings where id = 1;
  if coalesce(p_pin, '') <> coalesce(v_pin, '1234') then
    return jsonb_build_object('ok', false, 'error', 'PIN do lojista incorreto.');
  end if;

  if p_status not in ('enviado', 'preparando', 'saiu', 'concluido', 'cancelado') then
    return jsonb_build_object('ok', false, 'error', 'Status inválido.');
  end if;

  update public.orders
  set status = p_status,
      updated_at = now()
  where id = p_order_id
  returning * into v_order;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Pedido não encontrado.');
  end if;

  return jsonb_build_object('ok', true, 'order', public._brisa_order_json(v_order));
end;
$$;

-- ============================================================================
-- RPC 8 (Lojista): Excluir pedido (valida PIN)
-- ============================================================================
create or replace function public.brisa_admin_delete_order(p_pin text, p_order_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pin text;
begin
  select admin_pin into v_pin from public.store_settings where id = 1;
  if coalesce(p_pin, '') <> coalesce(v_pin, '1234') then
    return jsonb_build_object('ok', false, 'error', 'PIN do lojista incorreto.');
  end if;

  delete from public.orders where id = p_order_id;
  return jsonb_build_object('ok', true, 'id', p_order_id);
end;
$$;

-- ============================================================================
-- RPC 9 (Lojista): Alterar PIN do painel
-- ============================================================================
create or replace function public.brisa_admin_change_pin(p_current_pin text, p_new_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pin text;
  v_next text := btrim(coalesce(p_new_pin, ''));
begin
  select admin_pin into v_pin from public.store_settings where id = 1;
  if coalesce(p_current_pin, '') <> coalesce(v_pin, '1234') then
    return jsonb_build_object('ok', false, 'error', 'PIN atual incorreto.');
  end if;
  if char_length(v_next) < 4 or char_length(v_next) > 12 then
    return jsonb_build_object('ok', false, 'error', 'O novo PIN deve ter entre 4 e 12 caracteres.');
  end if;

  update public.store_settings
  set admin_pin = v_next,
      updated_at = now()
  where id = 1;

  return jsonb_build_object('ok', true);
end;
$$;

-- Permissões de execução para o cliente público (anon) do aplicativo web
grant execute on function public.brisa_register_account(text, text, text, text, text, jsonb) to anon, authenticated;
grant execute on function public.brisa_get_account(text) to anon, authenticated;
grant execute on function public.brisa_update_favorites(text, jsonb) to anon, authenticated;
grant execute on function public.brisa_create_order(text, text, text, text, text, text, text, text, text, boolean, jsonb, numeric) to anon, authenticated;
grant execute on function public.brisa_customer_mark_received(text, text) to anon, authenticated;
grant execute on function public.brisa_admin_overview(text) to anon, authenticated;
grant execute on function public.brisa_admin_update_order_status(text, text, text) to anon, authenticated;
grant execute on function public.brisa_admin_delete_order(text, text) to anon, authenticated;
grant execute on function public.brisa_admin_change_pin(text, text) to anon, authenticated;

-- ============================================================================
-- Módulo Financeiro: Despesas de Insumos & Custos da Ficha Técnica
-- ============================================================================
create table if not exists public.supply_expenses (
  id text primary key,
  expense_date date not null default current_date,
  category text not null default 'operacional',
  supply_id text not null default '',
  item_name text not null,
  qty numeric(10, 2) not null default 1,
  unit text not null default 'un',
  unit_price numeric(10, 2) not null default 0,
  total_cost numeric(10, 2) not null default 0,
  supplier text not null default '',
  payment text not null default 'Pix',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_brisa_expenses_date on public.supply_expenses (expense_date desc, created_at desc);

create table if not exists public.supply_catalog_costs (
  id integer primary key default 1 check (id = 1),
  costs jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.supply_catalog_costs (id, costs)
values (1, '{}'::jsonb)
on conflict (id) do nothing;

alter table public.supply_expenses enable row level security;
alter table public.supply_catalog_costs enable row level security;

create or replace function public._brisa_expense_json(e public.supply_expenses)
returns jsonb
language sql
immutable
as $$
  select jsonb_build_object(
    'id', e.id,
    'date', to_char(e.expense_date, 'YYYY-MM-DD'),
    'category', e.category,
    'supplyId', e.supply_id,
    'itemName', e.item_name,
    'qty', (e.qty)::float8,
    'unit', e.unit,
    'unitPrice', (e.unit_price)::float8,
    'totalCost', (e.total_cost)::float8,
    'supplier', e.supplier,
    'payment', e.payment,
    'notes', e.notes,
    'createdAt', e.created_at,
    'updatedAt', e.updated_at
  );
$$;

create or replace function public.brisa_admin_get_finance(p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pin text;
  v_expenses jsonb;
  v_costs jsonb;
begin
  select admin_pin into v_pin from public.store_settings where id = 1;
  if coalesce(p_pin, '') <> coalesce(v_pin, '1234') then
    return jsonb_build_object('authorized', false, 'error', 'PIN do lojista incorreto.');
  end if;

  select coalesce(jsonb_agg(public._brisa_expense_json(e) order by e.expense_date desc, e.created_at desc), '[]'::jsonb)
  into v_expenses
  from public.supply_expenses e;

  select coalesce(costs, '{}'::jsonb) into v_costs from public.supply_catalog_costs where id = 1;

  return jsonb_build_object(
    'authorized', true,
    'expenses', v_expenses,
    'supplyCosts', coalesce(v_costs, '{}'::jsonb)
  );
end;
$$;

create or replace function public.brisa_admin_save_expense(p_pin text, p_expense jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pin text;
  v_id text;
  v_row public.supply_expenses;
begin
  select admin_pin into v_pin from public.store_settings where id = 1;
  if coalesce(p_pin, '') <> coalesce(v_pin, '1234') then
    return jsonb_build_object('ok', false, 'error', 'PIN do lojista incorreto.');
  end if;

  v_id := coalesce(nullif(btrim(p_expense->>'id'), ''), 'EXP-' || extract(epoch from now())::bigint::text);

  insert into public.supply_expenses (
    id, expense_date, category, supply_id, item_name, qty, unit,
    unit_price, total_cost, supplier, payment, notes, created_at, updated_at
  )
  values (
    v_id,
    coalesce(nullif(btrim(p_expense->>'date'), '')::date, current_date),
    coalesce(nullif(btrim(p_expense->>'category'), ''), 'operacional'),
    coalesce(btrim(p_expense->>'supplyId'), ''),
    btrim(coalesce(p_expense->>'itemName', '')),
    greatest(0.01, coalesce((p_expense->>'qty')::numeric, 1)),
    coalesce(nullif(btrim(p_expense->>'unit'), ''), 'un'),
    coalesce((p_expense->>'unitPrice')::numeric, 0),
    coalesce((p_expense->>'totalCost')::numeric, 0),
    coalesce(btrim(p_expense->>'supplier'), ''),
    coalesce(nullif(btrim(p_expense->>'payment'), ''), 'Pix'),
    coalesce(btrim(p_expense->>'notes'), ''),
    now(),
    now()
  )
  on conflict (id) do update set
    expense_date = excluded.expense_date,
    category = excluded.category,
    supply_id = excluded.supply_id,
    item_name = excluded.item_name,
    qty = excluded.qty,
    unit = excluded.unit,
    unit_price = excluded.unit_price,
    total_cost = excluded.total_cost,
    supplier = excluded.supplier,
    payment = excluded.payment,
    notes = excluded.notes,
    updated_at = now()
  returning * into v_row;

  return jsonb_build_object('ok', true, 'expense', public._brisa_expense_json(v_row));
end;
$$;

create or replace function public.brisa_admin_delete_expense(p_pin text, p_expense_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pin text;
begin
  select admin_pin into v_pin from public.store_settings where id = 1;
  if coalesce(p_pin, '') <> coalesce(v_pin, '1234') then
    return jsonb_build_object('ok', false, 'error', 'PIN do lojista incorreto.');
  end if;

  delete from public.supply_expenses where id = p_expense_id;
  return jsonb_build_object('ok', true, 'id', p_expense_id);
end;
$$;

create or replace function public.brisa_admin_save_supply_costs(p_pin text, p_costs jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pin text;
begin
  select admin_pin into v_pin from public.store_settings where id = 1;
  if coalesce(p_pin, '') <> coalesce(v_pin, '1234') then
    return jsonb_build_object('ok', false, 'error', 'PIN do lojista incorreto.');
  end if;

  insert into public.supply_catalog_costs (id, costs, updated_at)
  values (1, coalesce(p_costs, '{}'::jsonb), now())
  on conflict (id) do update set
    costs = excluded.costs,
    updated_at = now();

  return jsonb_build_object('ok', true, 'supplyCosts', coalesce(p_costs, '{}'::jsonb));
end;
$$;

grant execute on function public.brisa_admin_get_finance(text) to anon, authenticated;
grant execute on function public.brisa_admin_save_expense(text, jsonb) to anon, authenticated;
grant execute on function public.brisa_admin_delete_expense(text, text) to anon, authenticated;
grant execute on function public.brisa_admin_save_supply_costs(text, jsonb) to anon, authenticated;

-- ============================================================================
-- Brisa do Sol Açaí — Alertas Instantâneos no Celular (ntfy + Telegram Bot)
-- Disparo 100% SERVER-SIDE direto do banco de dados Supabase via pg_net!
--
-- Correções incluídas nesta versão:
--   1. Ativação segura da extensão pg_net (sem erro de schema / non-relocatable)
--   2. Canal ntfy pré-preenchido automaticamente ('brisadosol-pedidos-8k4m9p2x')
--   3. Teste com atraso de 10s sem timeout no Supabase (delay nativo no ntfy e
--      statement_timeout estendido no Telegram)
--   4. Diagnóstico completo de erros (SQLERRM + logs de net._http_response)
--   5. 100% seguro rodar mais de uma vez (não apaga pedidos nem clientes)
--
-- Como aplicar:
--   Cole TODO este arquivo no "SQL Editor" do Supabase e clique em "Run".
-- ============================================================================

-- 1. Habilitar extensão HTTP assíncrona do Supabase sem erro de schema
do $$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_net') then
    begin
      create extension pg_net with schema extensions;
    exception when others then
      create extension if not exists pg_net;
    end;
  end if;
end;
$$;

-- 2. Adicionar colunas seguras de configuração de alertas em store_settings (RLS já ativo!)
alter table public.store_settings
  add column if not exists telegram_bot_token text not null default '',
  add column if not exists telegram_chat_id text not null default '',
  add column if not exists ntfy_topic text not null default 'brisadosol-pedidos-8k4m9p2x',
  add column if not exists panel_url text not null default '';

-- Garante que a linha id = 1 exista e tenha o canal ntfy preenchido caso esteja vazio
insert into public.store_settings (id, admin_pin, ntfy_topic)
values (1, '1234', 'brisadosol-pedidos-8k4m9p2x')
on conflict (id) do update
set ntfy_topic = case
  when btrim(coalesce(public.store_settings.ntfy_topic, '')) = ''
  then 'brisadosol-pedidos-8k4m9p2x'
  else public.store_settings.ntfy_topic
end;

-- 3. Remove versões antigas das funções/trigger de alerta para evitar ERROR 42P13
--    (mudança de nome/quantidade de parâmetros, ex.: p_token -> p_pin). Não apaga nenhuma tabela nem dado!
drop trigger if exists trg_brisa_order_push_alert on public.orders;

do $$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        '_brisa_fmt_brl',
        '_brisa_tg_escape',
        '_brisa_clean_ntfy_topic',
        '_brisa_send_push_payload',
        '_brisa_trg_notify_new_order',
        'brisa_admin_get_alert_config',
        'brisa_admin_save_alert_config',
        'brisa_admin_test_alert',
        'brisa_admin_check_alert_logs'
      )
  loop
    execute 'drop function if exists ' || r.sig || ' cascade';
  end loop;
end;
$$;

-- 4. Helper para formatar moeda BRL (R$ 12,34)
create or replace function public._brisa_fmt_brl(val numeric)
returns text
language sql
immutable
as $$
  select 'R$ ' || replace(to_char(coalesce(val, 0), 'FM999999990.00'), '.', ',');
$$;

-- 4. Helper de escape HTML para mensagens do Telegram
create or replace function public._brisa_tg_escape(str text)
returns text
language sql
immutable
as $$
  select replace(replace(replace(coalesce(str, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;');
$$;

-- 5. Helper para sanitizar o nome do canal ntfy (aceita tópico puro ou URL completa)
create or replace function public._brisa_clean_ntfy_topic(raw_topic text)
returns text
language sql
immutable
as $$
  select left(
    regexp_replace(
      regexp_replace(btrim(coalesce(raw_topic, '')), '^https?://ntfy\.sh/', '', 'i'),
      '[^a-zA-Z0-9_-]',
      '',
      'g'
    ),
    64
  );
$$;

-- Remove assinatura legada (11 parâmetros) para evitar sobrecarga ambígua no PostgreSQL
drop function if exists public._brisa_send_push_payload(text, text, text, text, text, text, text, text, jsonb, numeric, text);

-- 6. Função interna: envia push no Telegram Bot e/ou ntfy direto do servidor Supabase
create or replace function public._brisa_send_push_payload(
  p_order_id text,
  p_customer_name text,
  p_phone text,
  p_mode text,
  p_address text,
  p_neighborhood text,
  p_payment text,
  p_change_for text,
  p_items jsonb,
  p_subtotal numeric,
  p_only_channel text default 'all',
  p_delay_sec integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, net
as $$
declare
  v_cfg public.store_settings;
  v_total_str text := public._brisa_fmt_brl(p_subtotal);
  v_mode_label text := case when p_mode = 'retirada' then 'RETIRADA NO LOCAL' else 'DELIVERY' end;
  v_items_text text := '';
  v_item jsonb;
  v_unit_price numeric;
  v_qty numeric;
  v_tg_text text;
  v_tg_body jsonb;
  v_ntfy_topic text := '';
  v_ntfy_body jsonb;
  v_sent_tg boolean := false;
  v_sent_ntfy boolean := false;
  v_tg_req_id bigint := null;
  v_ntfy_req_id bigint := null;
  v_tg_error text := '';
  v_ntfy_error text := '';
  v_delay integer := least(greatest(coalesce(p_delay_sec, 0), 0), 30);
begin
  select * into v_cfg from public.store_settings where id = 1;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Configurações da loja não encontradas.');
  end if;

  if p_items is not null and jsonb_typeof(p_items) = 'array' then
    for v_item in select * from jsonb_array_elements(p_items)
    loop
      begin
        v_unit_price := coalesce(nullif(btrim(coalesce(v_item->>'unitPrice', '')), '')::numeric, 0);
      exception when others then
        v_unit_price := 0;
      end;
      begin
        v_qty := greatest(1, coalesce(nullif(btrim(coalesce(v_item->>'qty', '')), '')::numeric, 1));
      exception when others then
        v_qty := 1;
      end;

      v_items_text := v_items_text
        || '• ' || trunc(v_qty)::text || 'x '
        || coalesce(v_item->>'name', 'Item')
        || ' (' || public._brisa_fmt_brl(v_unit_price * v_qty) || ')'
        || E'\n';
    end loop;
  end if;

  -- A) Disparo para TELEGRAM BOT (Recomendado p/ tela bloqueada em Android & iPhone)
  if p_only_channel in ('all', 'telegram')
     and btrim(coalesce(v_cfg.telegram_bot_token, '')) <> ''
     and btrim(coalesce(v_cfg.telegram_chat_id, '')) <> '' then
    begin
      v_tg_text := '🚨 <b>NOVO PEDIDO #' || public._brisa_tg_escape(p_order_id) || ' — ' || public._brisa_tg_escape(v_total_str) || '!</b>' || E'\n\n'
        || '👤 <b>Cliente:</b> ' || public._brisa_tg_escape(p_customer_name) || E'\n'
        || '📱 <b>Telefone:</b> ' || public._brisa_tg_escape(p_phone) || E'\n'
        || '📦 <b>Modalidade:</b> ' || v_mode_label
        || case when p_mode <> 'retirada' and btrim(coalesce(p_address, '')) <> ''
                then E'\n📍 <b>Endereço:</b> ' || public._brisa_tg_escape(p_address)
                     || case when btrim(coalesce(p_neighborhood, '')) <> '' then ' — ' || public._brisa_tg_escape(p_neighborhood) else '' end
                else '' end
        || E'\n💳 <b>Pagamento:</b> ' || public._brisa_tg_escape(coalesce(nullif(btrim(p_payment), ''), 'Pix'))
        || case when btrim(coalesce(p_change_for, '')) <> '' then ' (Troco: ' || public._brisa_tg_escape(p_change_for) || ')' else '' end
        || case when v_items_text <> '' then E'\n\n🥣 <b>Itens:</b>\n' || public._brisa_tg_escape(rtrim(v_items_text, E'\n')) else '' end
        || E'\n\n💰 <b>TOTAL: ' || public._brisa_tg_escape(v_total_str) || '</b>';

      v_tg_body := jsonb_build_object(
        'chat_id', btrim(v_cfg.telegram_chat_id),
        'text', v_tg_text,
        'parse_mode', 'HTML',
        'disable_notification', false
      );

      if btrim(coalesce(v_cfg.panel_url, '')) like 'https://%' then
        v_tg_body := v_tg_body || jsonb_build_object(
          'reply_markup', jsonb_build_object(
            'inline_keyboard', jsonb_build_array(
              jsonb_build_array(
                jsonb_build_object('text', '📦 Abrir Painel do Lojista', 'url', btrim(v_cfg.panel_url))
              )
            )
          )
        );
      end if;

      select net.http_post(
        url := 'https://api.telegram.org/bot' || btrim(v_cfg.telegram_bot_token) || '/sendMessage',
        body := v_tg_body,
        params := '{}'::jsonb,
        headers := '{"Content-Type": "application/json"}'::jsonb,
        timeout_milliseconds := 5000
      ) into v_tg_req_id;
      v_sent_tg := true;
    exception when others then
      v_sent_tg := false;
      v_tg_error := SQLERRM;
    end;
  end if;

  -- B) Disparo para NTFY.SH (Prioridade 5 / Urgente direto do servidor Supabase — sem bloqueio CORS!)
  v_ntfy_topic := public._brisa_clean_ntfy_topic(v_cfg.ntfy_topic);
  if p_only_channel in ('all', 'ntfy') and v_ntfy_topic <> '' then
    begin
      v_ntfy_body := jsonb_build_object(
        'topic', v_ntfy_topic,
        'title', 'NOVO PEDIDO #' || coalesce(p_order_id, '0') || ' - ' || v_total_str || '!',
        'message', 'Cliente: ' || coalesce(p_customer_name, 'Cliente') || ' (' || coalesce(p_phone, '') || ')' || E'\n'
                   || 'Modalidade: ' || v_mode_label
                   || case when p_mode <> 'retirada' and btrim(coalesce(p_address, '')) <> ''
                           then ' - ' || p_address
                                || case when btrim(coalesce(p_neighborhood, '')) <> '' then ' (' || p_neighborhood || ')' else '' end
                           else '' end || E'\n'
                   || 'Pagamento: ' || coalesce(nullif(btrim(p_payment), ''), 'Pix')
                   || case when btrim(coalesce(p_change_for, '')) <> '' then ' | Troco: ' || p_change_for else '' end || E'\n'
                   || case when v_items_text <> '' then E'Itens:\n' || rtrim(v_items_text, E'\n') || E'\n' else '' end
                   || 'TOTAL: ' || v_total_str,
        'priority', 5,
        'tags', jsonb_build_array('rotating_light', 'icecream', 'moneybag')
      );

      -- Usa delay nativo do servidor ntfy (evita pg_sleep / statement_timeout no Supabase!)
      if v_delay > 0 then
        v_ntfy_body := v_ntfy_body || jsonb_build_object('delay', v_delay::text || 's');
      end if;

      if btrim(coalesce(v_cfg.panel_url, '')) like 'https://%' then
        v_ntfy_body := v_ntfy_body || jsonb_build_object(
          'click', btrim(v_cfg.panel_url),
          'actions', jsonb_build_array(
            jsonb_build_object('action', 'view', 'label', 'Abrir Painel', 'url', btrim(v_cfg.panel_url))
          )
        );
      end if;

      select net.http_post(
        url := 'https://ntfy.sh/',
        body := v_ntfy_body,
        params := '{}'::jsonb,
        headers := '{"Content-Type": "application/json"}'::jsonb,
        timeout_milliseconds := 5000
      ) into v_ntfy_req_id;
      v_sent_ntfy := true;
    exception when others then
      v_sent_ntfy := false;
      v_ntfy_error := SQLERRM;
    end;
  end if;

  return jsonb_build_object(
    'ok', (v_sent_tg or v_sent_ntfy),
    'telegramSent', v_sent_tg,
    'telegramRequestId', v_tg_req_id,
    'telegramError', v_tg_error,
    'ntfySent', v_sent_ntfy,
    'ntfyTopic', v_ntfy_topic,
    'ntfyRequestId', v_ntfy_req_id,
    'ntfyError', v_ntfy_error
  );
end;
$$;

-- 7. Trigger automático: dispara push server-side em TODO novo pedido inserido!
create or replace function public._brisa_trg_notify_new_order()
returns trigger
language plpgsql
security definer
set search_path = public, extensions, net
as $$
begin
  perform public._brisa_send_push_payload(
    NEW.id,
    NEW.customer_name,
    NEW.phone,
    NEW.mode,
    NEW.address,
    NEW.neighborhood,
    NEW.payment,
    NEW.change_for,
    NEW.items,
    NEW.subtotal,
    'all',
    0
  );
  return NEW;
exception when others then
  -- Nunca impede a gravação do pedido caso um serviço externo oscile
  return NEW;
end;
$$;

drop trigger if exists trg_brisa_order_push_alert on public.orders;
create trigger trg_brisa_order_push_alert
  after insert on public.orders
  for each row
  execute function public._brisa_trg_notify_new_order();

-- 8. RPC 14 (Lojista): Ler configuração de alertas (validado por PIN)
create or replace function public.brisa_admin_get_alert_config(p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cfg public.store_settings;
begin
  select * into v_cfg from public.store_settings where id = 1;
  if coalesce(p_pin, '') <> coalesce(v_cfg.admin_pin, '1234') then
    return jsonb_build_object('authorized', false, 'error', 'PIN do lojista incorreto.');
  end if;

  return jsonb_build_object(
    'authorized', true,
    'telegramConfigured', (btrim(coalesce(v_cfg.telegram_bot_token, '')) <> '' and btrim(coalesce(v_cfg.telegram_chat_id, '')) <> ''),
    'telegramChatId', coalesce(v_cfg.telegram_chat_id, ''),
    'telegramTokenHint', case when char_length(coalesce(v_cfg.telegram_bot_token, '')) > 10
                              then left(v_cfg.telegram_bot_token, 6) || '...' || right(v_cfg.telegram_bot_token, 4)
                              else '' end,
    'ntfyTopic', public._brisa_clean_ntfy_topic(v_cfg.ntfy_topic),
    'panelUrl', coalesce(v_cfg.panel_url, '')
  );
end;
$$;

-- 9. RPC 15 (Lojista): Salvar configuração de Telegram e/ou ntfy (validado por PIN)
create or replace function public.brisa_admin_save_alert_config(
  p_pin text,
  p_telegram_token text default null,
  p_telegram_chat_id text default null,
  p_ntfy_topic text default null,
  p_panel_url text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cfg public.store_settings;
begin
  select * into v_cfg from public.store_settings where id = 1;
  if coalesce(p_pin, '') <> coalesce(v_cfg.admin_pin, '1234') then
    return jsonb_build_object('ok', false, 'error', 'PIN do lojista incorreto.');
  end if;

  update public.store_settings
  set
    telegram_bot_token = case when p_telegram_token is not null then btrim(p_telegram_token) else telegram_bot_token end,
    telegram_chat_id   = case when p_telegram_chat_id is not null then btrim(p_telegram_chat_id) else telegram_chat_id end,
    ntfy_topic         = case when p_ntfy_topic is not null then public._brisa_clean_ntfy_topic(p_ntfy_topic) else ntfy_topic end,
    panel_url          = case when p_panel_url is not null then btrim(p_panel_url) else panel_url end,
    updated_at         = now()
  where id = 1;

  return public.brisa_admin_get_alert_config(p_pin) || jsonb_build_object('ok', true);
end;
$$;

-- 10. RPC 16 (Lojista): Enviar alerta de teste direto do servidor Supabase
-- statement_timeout = 20s garante que o teste com atraso no Telegram não seja abortado pelo timeout de 3s da role anon
create or replace function public.brisa_admin_test_alert(
  p_pin text,
  p_channel text default 'ntfy',
  p_delay_sec integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, net
set statement_timeout = '20s'
as $$
declare
  v_cfg public.store_settings;
  v_channel text := lower(coalesce(nullif(btrim(p_channel), ''), 'ntfy'));
  v_delay integer := least(greatest(coalesce(p_delay_sec, 0), 0), 15);
  v_res jsonb;
begin
  select * into v_cfg from public.store_settings where id = 1;
  if coalesce(p_pin, '') <> coalesce(v_cfg.admin_pin, '1234') then
    return jsonb_build_object('ok', false, 'error', 'PIN do lojista incorreto.');
  end if;

  -- Para Telegram, aguarda antes de enviar; para ntfy, usa o delay nativo no payload (commit imediato!)
  if v_delay > 0 and v_channel in ('telegram', 'all') then
    perform pg_sleep(v_delay);
  end if;

  v_res := public._brisa_send_push_payload(
    'TESTE',
    'Teste Tela Bloqueada (Brisa do Sol)',
    '(84) 99452-7534',
    'delivery',
    'Seu celular recebeu o alerta com a tela bloqueada!',
    'Centro',
    'Pix',
    '',
    '[{"qty":1,"name":"Ferrero Rocher (Copo Trufado 400 ml)","unitPrice":22},{"qty":1,"name":"Brisa Supremo 300 ml","unitPrice":16}]'::jsonb,
    38.00,
    v_channel,
    case when v_channel = 'ntfy' then v_delay else 0 end
  );

  return v_res;
end;
$$;

-- 11. RPC 17 (Lojista): Consultar últimos retornos HTTP do pg_net para diagnóstico rápido
create or replace function public.brisa_admin_check_alert_logs(p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, net
as $$
declare
  v_cfg public.store_settings;
  v_logs jsonb := '[]'::jsonb;
begin
  select * into v_cfg from public.store_settings where id = 1;
  if coalesce(p_pin, '') <> coalesce(v_cfg.admin_pin, '1234') then
    return jsonb_build_object('authorized', false, 'error', 'PIN do lojista incorreto.');
  end if;

  begin
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', r.id,
          'statusCode', r.status_code,
          'timedOut', r.timed_out,
          'errorMsg', coalesce(r.error_msg, ''),
          'created', r.created
        )
        order by r.created desc
      ),
      '[]'::jsonb
    )
    into v_logs
    from (
      select id, status_code, timed_out, error_msg, created
      from net._http_response
      order by created desc
      limit 5
    ) r;
  exception when others then
    return jsonb_build_object('authorized', true, 'logs', '[]'::jsonb, 'note', SQLERRM);
  end;

  return jsonb_build_object('authorized', true, 'logs', v_logs);
end;
$$;

grant execute on function public.brisa_admin_get_alert_config(text) to anon, authenticated;
grant execute on function public.brisa_admin_save_alert_config(text, text, text, text, text) to anon, authenticated;
grant execute on function public.brisa_admin_test_alert(text, text, integer) to anon, authenticated;
grant execute on function public.brisa_admin_check_alert_logs(text) to anon, authenticated;

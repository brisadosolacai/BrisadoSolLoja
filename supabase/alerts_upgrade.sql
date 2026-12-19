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

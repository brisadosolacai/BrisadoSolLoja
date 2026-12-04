/**
 * Brisa do Sol Açaí — Painel Simples do Lojista
 * Gerencia pedidos recebidos (status em tempo real, WhatsApp para cliente, impressão de comanda)
 * e lista de clientes cadastrados. Funciona em modo Servidor Local (db.json) e modo Estático (localStorage).
 */
(function () {
  const S = window.BRISA_STORAGE;
  const LOCAL_DB_KEY = "brisa_app_local_db_v1";
  const LOCAL_PIN_KEY = "brisa_admin_local_pin_v1";
  const SESSION_PIN_KEY = "brisa_admin_session_pin_v1";

  const mainEl = document.getElementById("adminMain");
  const syncBadge = document.getElementById("adminSyncBadge");
  const refreshBtn = document.getElementById("adminRefreshBtn");
  const pinBtn = document.getElementById("adminPinBtn");
  const lockBtn = document.getElementById("adminLockBtn");

  let toastTimer = null;
  let pollTimer = null;
  let pendingDeleteId = null;

  const STATUS_LIST = [
    { id: "enviado", label: "Novo / Recebido", short: "Recebido" },
    { id: "preparando", label: "Em Preparo", short: "Preparando" },
    { id: "saiu", label: "Pronto / Saiu p/ Entrega", short: "Pronto / Saiu" },
    { id: "concluido", label: "Concluído", short: "Concluído" },
    { id: "cancelado", label: "Cancelado", short: "Cancelar" }
  ];

  const state = {
    pin: sessionStorage.getItem(SESSION_PIN_KEY) || "",
    unlocked: false,
    tab: "pedidos",
    statusFilter: "todos",
    search: "",
    customerSearch: "",
    autoRefresh: true,
    orders: [],
    accounts: []
  };

  function showToast(msg) {
    const el = document.getElementById("brisaToast");
    if (!el) return;
    el.innerHTML = `<span class="toast-dot">✓</span><span>${S.escapeHtml(msg)}</span>`;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function updateSyncBadge() {
    const mode = S.getBackendMode();
    if (mode === "supabase") {
      syncBadge.className = "sync-badge";
      syncBadge.textContent = "● Nuvem Supabase (Online)";
    } else if (mode === "local-server") {
      syncBadge.className = "sync-badge";
      syncBadge.textContent = "● Servidor Local (db.json)";
    } else {
      syncBadge.className = "sync-badge local";
      syncBadge.textContent = "● Dados deste Dispositivo";
    }
  }

  function getLocalPin() {
    return localStorage.getItem(LOCAL_PIN_KEY) || "1234";
  }

  function readLocalDb() {
    try {
      const parsed = JSON.parse(localStorage.getItem(LOCAL_DB_KEY) || "{}");
      return {
        nextOrderSeq: Number(parsed.nextOrderSeq || 1001),
        accounts: parsed.accounts || {},
        orders: Array.isArray(parsed.orders) ? parsed.orders : []
      };
    } catch {
      return { nextOrderSeq: 1001, accounts: {}, orders: [] };
    }
  }

  function writeLocalDb(db) {
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
  }

  async function fetchAdminData(pinToTry, silent) {
    const pin = String(pinToTry !== undefined ? pinToTry : state.pin).trim();
    const mode = S.getBackendMode();

    if (mode === "supabase") {
      const data = await S.callCloudRpc("brisa_admin_overview", { p_pin: pin });
      if (!data || !data.authorized) {
        throw new Error(data?.error || "PIN do lojista incorreto.");
      }
      state.pin = pin;
      state.unlocked = true;
      state.orders = Array.isArray(data.orders) ? data.orders : [];
      state.accounts = Array.isArray(data.accounts) ? data.accounts : [];
      sessionStorage.setItem(SESSION_PIN_KEY, pin);
    } else if (mode === "local-server") {
      const res = await fetch(`/api/admin/overview?pin=${encodeURIComponent(pin)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "PIN incorreto.");
      }
      state.pin = pin;
      state.unlocked = true;
      state.orders = Array.isArray(data.orders) ? data.orders : [];
      state.accounts = Array.isArray(data.accounts) ? data.accounts : [];
      sessionStorage.setItem(SESSION_PIN_KEY, pin);
    } else {
      if (pin !== getLocalPin()) {
        throw new Error("PIN do lojista incorreto.");
      }
      const db = readLocalDb();
      state.pin = pin;
      state.unlocked = true;
      state.orders = db.orders;
      state.accounts = Object.values(db.accounts);
      sessionStorage.setItem(SESSION_PIN_KEY, pin);
    }

    refreshBtn.classList.remove("hidden");
    pinBtn.classList.remove("hidden");
    lockBtn.classList.remove("hidden");
    startAutoRefresh();
    renderDashboard();
    if (!silent) showToast("Painel atualizado!");
  }

  async function setOrderStatus(orderId, newStatus) {
    const mode = S.getBackendMode();

    if (mode === "supabase") {
      try {
        const res = await S.callCloudRpc("brisa_admin_update_order_status", {
          p_pin: state.pin,
          p_order_id: orderId,
          p_status: newStatus
        });
        if (!res || !res.ok) {
          showToast(res?.error || "Erro ao atualizar status na nuvem.");
          return;
        }
      } catch (err) {
        showToast(err.message || "Erro ao atualizar status.");
        return;
      }
    } else if (mode === "local-server") {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) {
        showToast("Erro ao atualizar status.");
        return;
      }
    } else {
      const db = readLocalDb();
      const target = db.orders.find((o) => o.id === orderId);
      if (target) {
        target.status = newStatus;
        target.updatedAt = new Date().toISOString();
        writeLocalDb(db);
      }
    }

    const item = state.orders.find((o) => o.id === orderId);
    if (item) item.status = newStatus;
    const stObj = STATUS_LIST.find((s) => s.id === newStatus);
    showToast(`Pedido #${orderId} → ${stObj ? stObj.label : newStatus}`);
    renderDashboard();
  }

  async function deleteOrder(orderId) {
    const mode = S.getBackendMode();

    if (mode === "supabase") {
      try {
        const res = await S.callCloudRpc("brisa_admin_delete_order", {
          p_pin: state.pin,
          p_order_id: orderId
        });
        if (!res || !res.ok) {
          showToast(res?.error || "Erro ao excluir pedido.");
          return;
        }
      } catch (err) {
        showToast(err.message || "Erro ao excluir pedido.");
        return;
      }
    } else if (mode === "local-server") {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, { method: "DELETE" });
      if (!res.ok) {
        showToast("Erro ao excluir pedido.");
        return;
      }
    } else {
      const db = readLocalDb();
      db.orders = db.orders.filter((o) => o.id !== orderId);
      writeLocalDb(db);
    }

    state.orders = state.orders.filter((o) => o.id !== orderId);
    showToast(`Pedido #${orderId} excluído.`);
    renderDashboard();
  }

  function buildCustomerNotifyUrl(order) {
    const first = S.firstName(order.customerName);
    let statusLine = `recebemos seu pedido *#${order.id}* na Brisa do Sol Açaí!`;
    if (order.status === "preparando") {
      statusLine = `seu pedido *#${order.id}* já está *em preparo* fresquinho na hora! 🥣✨`;
    } else if (order.status === "saiu") {
      statusLine =
        order.mode === "delivery"
          ? `seu pedido *#${order.id}* acabou de *sair para entrega*! 🛵💨`
          : `seu pedido *#${order.id}* está *prontinho para retirada*! 🛍️☀️`;
    } else if (order.status === "concluido") {
      statusLine = `obrigado pela preferência no pedido *#${order.id}*! Esperamos que tenha amado seu açaí. 💜`;
    } else if (order.status === "cancelado") {
      statusLine = `informamos que o pedido *#${order.id}* foi cancelado. Qualquer dúvida estamos à disposição!`;
    }

    const msg = `Olá, ${first}! ☀️\nAqui é da *Brisa do Sol Açaí* — ${statusLine}`;
    const cleanPhone = S.normalizePhone(order.phone);
    return `https://wa.me/55${cleanPhone}?text=${encodeURIComponent(msg)}`;
  }

  function printKitchenTicket(order) {
    const win = window.open("", "_blank", "width=380,height=640");
    if (!win) {
      showToast("Libere pop-ups para imprimir a comanda.");
      return;
    }
    const itemsHtml = (order.items || [])
      .map(
        (i) => `
      <div style="margin-bottom:8px;border-bottom:1px dashed #999;padding-bottom:6px;">
        <strong>${i.qty}x ${S.escapeHtml(i.name)}</strong> — ${S.money(i.unitPrice * i.qty)}
        ${i.details && i.details.length ? `<div style="font-size:12px;margin-top:3px;">${i.details.map((d) => "• " + S.escapeHtml(d)).join("<br>")}</div>` : ""}
      </div>
    `
      )
      .join("");

    win.document.write(`
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8">
        <title>Comanda #${S.escapeHtml(order.id)}</title>
        <style>
          body { font-family: monospace; max-width: 300px; margin: 12px auto; color: #000; font-size: 13px; }
          h2, p { margin: 4px 0; }
          hr { border: none; border-top: 1px dashed #000; margin: 10px 0; }
        </style>
      </head>
      <body>
        <h2 style="text-align:center;">BRISA DO SOL AÇAÍ</h2>
        <p style="text-align:center;">COMANDA #${S.escapeHtml(order.id)}</p>
        <p style="text-align:center;">${S.escapeHtml(S.formatDateTime(order.createdAt))}</p>
        <hr>
        <p><strong>Cliente:</strong> ${S.escapeHtml(order.customerName)}</p>
        <p><strong>Tel:</strong> ${S.escapeHtml(S.formatPhone(order.phone))}</p>
        <p><strong>Modalidade:</strong> ${order.mode === "delivery" ? "DELIVERY" : "RETIRADA"}</p>
        ${order.mode === "delivery" ? `<p><strong>End:</strong> ${S.escapeHtml(order.address)}${order.neighborhood ? " - " + S.escapeHtml(order.neighborhood) : ""}${order.reference ? " (" + S.escapeHtml(order.reference) + ")" : ""}</p>` : ""}
        <p><strong>Pagamento:</strong> ${S.escapeHtml(order.payment)}${order.changeFor ? " | Troco: " + S.escapeHtml(order.changeFor) : ""}</p>
        ${order.notes ? `<p><strong>Obs:</strong> ${S.escapeHtml(order.notes)}</p>` : ""}
        <hr>
        ${itemsHtml}
        <p style="font-size:15px;"><strong>TOTAL: ${S.money(order.subtotal)}</strong></p>
        <script>window.onload = function(){ window.print(); };<\/script>
      </body>
      </html>
    `);
    win.document.close();
  }

  function exportCsv() {
    if (!state.orders.length) {
      showToast("Não há pedidos para exportar.");
      return;
    }
    const header = ["Codigo", "Data", "Status", "Cliente", "Telefone", "Modalidade", "Endereco", "Pagamento", "Subtotal", "Itens"];
    const rows = state.orders.map((o) => [
      o.id,
      S.formatDateTime(o.createdAt),
      o.status,
      o.customerName,
      S.formatPhone(o.phone),
      o.mode === "delivery" ? "Delivery" : "Retirada",
      [o.address, o.neighborhood, o.reference].filter(Boolean).join(" - "),
      o.payment,
      Number(o.subtotal || 0).toFixed(2).replace(".", ","),
      (o.items || []).map((i) => `${i.qty}x ${i.name}`).join(" | ")
    ]);

    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${String(cell || "").replace(/"/g, '""')}"`).join(";"))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pedidos-brisa-do-sol-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Relatório CSV exportado!");
  }

  function startAutoRefresh() {
    clearInterval(pollTimer);
    if (!state.autoRefresh || !state.unlocked) return;
    pollTimer = setInterval(() => {
      if (state.unlocked) fetchAdminData(state.pin, true).catch(() => {});
    }, 15000);
  }

  // =========================================================================
  // Tela de Bloqueio (PIN)
  // =========================================================================
  function renderPinGate(errorMessage) {
    refreshBtn.classList.add("hidden");
    pinBtn.classList.add("hidden");
    lockBtn.classList.add("hidden");
    clearInterval(pollTimer);

    mainEl.innerHTML = `
      <section class="sub-banner">
        <div class="container">
          <h1>Painel do Lojista</h1>
          <nav class="breadcrumb-pill"><a href="index.html">App do Cliente</a><span class="sep">/</span><span>Área Administrativa</span></nav>
        </div>
      </section>
      <section class="section-tight section-white">
        <div class="container">
          <div class="auth-gate-card">
            <h2>Acesso Restrito</h2>
            <p>Digite o PIN do lojista para visualizar todos os pedidos recebidos, atualizar status e consultar clientes cadastrados.</p>
            ${errorMessage ? `<div class="form-error">${S.escapeHtml(errorMessage)}</div>` : ""}
            <form id="adminPinLoginForm" class="form-stack" style="text-align:left;">
              <div class="field-group">
                <label for="adminPinInput">PIN de acesso *</label>
                <input type="password" id="adminPinInput" placeholder="Digite o PIN" autofocus required>
              </div>
              <button type="submit" class="btn btn-purple btn-full" style="margin-top:6px;">Entrar no Painel →</button>
            </form>
            <p style="font-size:0.78rem;color:var(--text-muted);margin-top:16px;margin-bottom:0;">
              PIN inicial padrão: <strong>1234</strong> (você pode alterar após entrar).
            </p>
          </div>
        </div>
      </section>
    `;

    document.getElementById("adminPinLoginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const val = document.getElementById("adminPinInput").value.trim();
      try {
        await fetchAdminData(val, false);
      } catch (err) {
        renderPinGate(err.message);
      }
    });
  }

  // =========================================================================
  // Dashboard Principal
  // =========================================================================
  function renderDashboard() {
    const todayKey = new Date().toISOString().slice(0, 10);
    const nonCancelled = state.orders.filter((o) => o.status !== "cancelado");
    const todayOrders = nonCancelled.filter((o) => String(o.createdAt || "").slice(0, 10) === todayKey);
    const todayRevenue = todayOrders.reduce((acc, o) => acc + Number(o.subtotal || 0), 0);
    const totalRevenue = nonCancelled.reduce((acc, o) => acc + Number(o.subtotal || 0), 0);
    const openOrders = state.orders.filter((o) => ["enviado", "preparando", "saiu"].includes(o.status));

    const statusCounts = {
      todos: state.orders.length,
      enviado: state.orders.filter((o) => o.status === "enviado").length,
      preparando: state.orders.filter((o) => o.status === "preparando").length,
      saiu: state.orders.filter((o) => o.status === "saiu").length,
      concluido: state.orders.filter((o) => o.status === "concluido").length,
      cancelado: state.orders.filter((o) => o.status === "cancelado").length
    };

    const filteredOrders = state.orders.filter((o) => {
      if (state.statusFilter !== "todos" && o.status !== state.statusFilter) return false;
      if (state.search) {
        const q = state.search.toLowerCase();
        const hay = `${o.id} ${o.customerName} ${o.phone} ${o.address} ${o.neighborhood} ${(o.items || []).map((i) => i.name).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const filteredCustomers = state.accounts.filter((c) => {
      if (!state.customerSearch) return true;
      const q = state.customerSearch.toLowerCase();
      return `${c.name} ${c.phone} ${c.address} ${c.neighborhood}`.toLowerCase().includes(q);
    });

    mainEl.innerHTML = `
      <div class="app-view">
        <section class="sub-banner" style="padding:36px 0 42px;">
          <div class="container">
            <h1>Painel do Lojista</h1>
            <nav class="breadcrumb-pill"><a href="index.html">App do Cliente</a><span class="sep">/</span><span>Gestão de Pedidos &amp; Clientes</span></nav>
          </div>
        </section>

        <section class="section-tight section-white">
          <div class="container">
            <!-- 4 KPIs -->
            <div class="kpi-grid-4">
              <div class="kpi-tile">
                <span>Pedidos Hoje</span>
                <strong>${todayOrders.length}</strong>
                <div class="kpi-sub">${S.money(todayRevenue)} faturado hoje</div>
              </div>
              <div class="kpi-tile">
                <span>Em Aberto / Preparo</span>
                <strong class="pink">${openOrders.length}</strong>
                <div class="kpi-sub">${statusCounts.enviado} novo(s) • ${statusCounts.preparando} em preparo</div>
              </div>
              <div class="kpi-tile">
                <span>Faturamento Total</span>
                <strong>${S.money(totalRevenue)}</strong>
                <div class="kpi-sub">${nonCancelled.length} pedido(s) válidos</div>
              </div>
              <div class="kpi-tile">
                <span>Clientes Cadastrados</span>
                <strong>${state.accounts.length}</strong>
                <div class="kpi-sub">Contas identificadas por telefone</div>
              </div>
            </div>

            <!-- Abas Principais -->
            <div class="admin-tabs-bar">
              <div class="filter-pills-row" style="margin-bottom:0;">
                <button type="button" class="filter-pill ${state.tab === "pedidos" ? "active" : ""}" data-atab="pedidos">📦 Pedidos (${state.orders.length})</button>
                <button type="button" class="filter-pill ${state.tab === "clientes" ? "active" : ""}" data-atab="clientes">👥 Clientes Cadastrados (${state.accounts.length})</button>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
                <label class="check-row" style="font-weight:600;">
                  <input type="checkbox" id="autoRefreshToggle" ${state.autoRefresh ? "checked" : ""}>
                  <span>Atualizar a cada 15s</span>
                </label>
                <button type="button" class="btn btn-soft btn-sm" id="exportCsvBtn">↓ Exportar CSV</button>
              </div>
            </div>

            ${
              state.tab === "pedidos"
                ? renderOrdersTab(filteredOrders, statusCounts)
                : renderCustomersTab(filteredCustomers)
            }
          </div>
        </section>
      </div>
    `;

    bindDashboardEvents();
  }

  function renderOrdersTab(filteredOrders, counts) {
    return `
      <div class="shop-toolbar" style="margin-bottom:18px;">
        <div class="pill-search" style="width:340px;">
          <input type="search" id="adminOrderSearch" value="${S.escapeHtml(state.search)}" placeholder="Buscar por #BS-1001, cliente, telefone ou item...">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        </div>
        <span style="font-size:0.86rem;color:var(--text-muted);">Exibindo <strong>${filteredOrders.length}</strong> de ${state.orders.length} pedidos</span>
      </div>

      <div class="filter-pills-row">
        <button type="button" class="filter-pill ${state.statusFilter === "todos" ? "active" : ""}" data-sf="todos">Todos (${counts.todos})</button>
        <button type="button" class="filter-pill ${state.statusFilter === "enviado" ? "active" : ""}" data-sf="enviado">Novos (${counts.enviado})</button>
        <button type="button" class="filter-pill ${state.statusFilter === "preparando" ? "active" : ""}" data-sf="preparando">Em Preparo (${counts.preparando})</button>
        <button type="button" class="filter-pill ${state.statusFilter === "saiu" ? "active" : ""}" data-sf="saiu">Pronto / Entrega (${counts.saiu})</button>
        <button type="button" class="filter-pill ${state.statusFilter === "concluido" ? "active" : ""}" data-sf="concluido">Concluídos (${counts.concluido})</button>
        <button type="button" class="filter-pill ${state.statusFilter === "cancelado" ? "active" : ""}" data-sf="cancelado">Cancelados (${counts.cancelado})</button>
      </div>

      ${
        filteredOrders.length === 0
          ? `
        <div class="empty-state-box">
          <h3>Nenhum pedido encontrado</h3>
          <p>${state.orders.length === 0 ? "Assim que um cliente finalizar um pedido no App, ele aparecerá aqui automaticamente." : "Tente limpar o filtro de status ou o termo de busca."}</p>
          ${state.orders.length > 0 ? `<button type="button" class="btn btn-pink btn-sm" id="clearAdminFiltersBtn">Mostrar todos os pedidos</button>` : `<a href="index.html" class="btn btn-purple btn-sm">Ir para o App do Cliente</a>`}
        </div>
      `
          : `
        <div class="orders-list">
          ${filteredOrders
            .map((order) => {
              const stMeta = STATUS_LIST.find((s) => s.id === order.status) || STATUS_LIST[0];
              return `
                <article class="admin-order-card st-${S.escapeHtml(order.status || "enviado")}">
                  <div class="order-card-top">
                    <div class="order-code-wrap">
                      <span class="order-code" style="font-size:1.18rem;">#${S.escapeHtml(order.id)}</span>
                      <span class="order-date">${S.escapeHtml(S.formatDateTime(order.createdAt))}</span>
                      <span class="meta-chip">${order.mode === "delivery" ? "🛵 Delivery" : "🛍️ Retirada"}</span>
                    </div>
                    <div style="display:flex;align-items:center;gap:12px;">
                      <span class="status-badge ${S.escapeHtml(order.status || "enviado")}">${S.escapeHtml(stMeta.label)}</span>
                      <strong class="order-total-tag">${S.money(order.subtotal)}</strong>
                    </div>
                  </div>

                  <div class="admin-customer-strip">
                    <div><span>Cliente: </span><strong>${S.escapeHtml(order.customerName)}</strong></div>
                    <div><span>Telefone: </span><a href="https://wa.me/55${S.normalizePhone(order.phone)}" target="_blank" rel="noopener" style="color:var(--pink);font-weight:700;">${S.escapeHtml(S.formatPhone(order.phone))}</a></div>
                    <div><span>Pagamento: </span><strong>${S.escapeHtml(order.payment)}</strong>${order.changeFor ? ` (Troco p/ ${S.escapeHtml(order.changeFor)})` : ""}</div>
                    ${
                      order.mode === "delivery"
                        ? `<div style="flex-basis:100%;"><span>Endereço: </span><strong>${S.escapeHtml(order.address)}${order.neighborhood ? " — " + S.escapeHtml(order.neighborhood) : ""}${order.reference ? " (" + S.escapeHtml(order.reference) + ")" : ""}</strong></div>`
                        : ""
                    }
                  </div>

                  ${order.notes ? `<div class="admin-note-box"><strong>Observação do cliente:</strong> ${S.escapeHtml(order.notes)}</div>` : ""}

                  <div class="order-items-preview">
                    ${(order.items || [])
                      .map(
                        (item) => `
                      <div class="order-mini-row">
                        <div class="order-mini-left">
                          <div class="order-mini-thumb" style="background:${S.escapeHtml(item.tileBg || "#F7F2F7")}">
                            <img src="${S.escapeHtml(item.image || "assets/images/hero-acai.jpg")}" alt="${S.escapeHtml(item.name)}">
                          </div>
                          <div>
                            <strong>${item.qty}x ${S.escapeHtml(item.name)}</strong>
                            <small>${S.escapeHtml((item.details || []).join(" • "))}</small>
                            ${item.isAdvanceOrder ? `<span style="display:inline-block;margin-top:4px;padding:2px 8px;border-radius:999px;background:var(--gold-soft);color:#9a5800;font-size:0.72rem;font-weight:700;">⚠️ Base alternativa (1 dia de antecedência)</span>` : ""}
                          </div>
                        </div>
                        <strong>${S.money(item.unitPrice * item.qty)}</strong>
                      </div>
                    `
                      )
                      .join("")}
                  </div>

                  <!-- Controle Rápido de Status -->
                  <div class="status-stepper" aria-label="Alterar status do pedido">
                    ${STATUS_LIST.map(
                      (st) => `
                      <button type="button" class="status-step-btn st-${st.id} ${order.status === st.id ? "active" : ""}" data-set-st="${st.id}" data-oid="${S.escapeHtml(order.id)}">
                        ${st.short}
                      </button>
                    `
                    ).join("")}
                  </div>

                  <div class="order-card-bottom">
                    <div class="order-actions-row">
                      <a href="${buildCustomerNotifyUrl(order)}" target="_blank" rel="noopener" class="btn btn-green btn-sm">📲 Avisar Cliente no WhatsApp</a>
                      <button type="button" class="btn btn-soft btn-sm" data-print-oid="${S.escapeHtml(order.id)}">🖨️ Imprimir Comanda</button>
                    </div>
                    <button type="button" class="btn btn-danger-soft btn-sm" data-del-oid="${S.escapeHtml(order.id)}">Excluir</button>
                  </div>
                </article>
              `;
            })
            .join("")}
        </div>
      `
      }
    `;
  }

  function renderCustomersTab(customers) {
    return `
      <div class="shop-toolbar" style="margin-bottom:18px;">
        <div class="pill-search" style="width:340px;">
          <input type="search" id="adminCustSearch" value="${S.escapeHtml(state.customerSearch)}" placeholder="Buscar cliente por nome, telefone ou bairro...">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        </div>
        <span style="font-size:0.86rem;color:var(--text-muted);"><strong>${customers.length}</strong> cliente(s) cadastrado(s)</span>
      </div>

      ${
        customers.length === 0
          ? `
        <div class="empty-state-box">
          <h3>Nenhum cliente cadastrado</h3>
          <p>Quando os clientes cadastrarem nome e telefone no App ou finalizarem um pedido, aparecerão listados aqui.</p>
        </div>
      `
          : `
        <div class="customers-table-wrap">
          <table class="customers-table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Telefone / WhatsApp</th>
                <th>Endereço Padrão</th>
                <th>Pedidos</th>
                <th>Total Gasto</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              ${customers
                .map((c) => {
                  const cOrders = state.orders.filter((o) => o.phone === c.phone && o.status !== "cancelado");
                  const cTotal = cOrders.reduce((acc, o) => acc + Number(o.subtotal || 0), 0);
                  const addr = [c.address, c.neighborhood].filter(Boolean).join(" — ") || "Não informado";
                  return `
                    <tr>
                      <td>
                        <div style="display:flex;align-items:center;gap:10px;">
                          <span class="avatar-dot">${S.escapeHtml(S.getInitials(c.name))}</span>
                          <div>
                            <strong style="display:block;">${S.escapeHtml(c.name)}</strong>
                            <small style="color:var(--text-muted);">Desde ${S.escapeHtml(S.formatDateShort(c.createdAt))}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <a href="https://wa.me/55${S.normalizePhone(c.phone)}" target="_blank" rel="noopener" style="color:var(--pink);font-weight:700;">
                          ${S.escapeHtml(S.formatPhone(c.phone))}
                        </a>
                      </td>
                      <td>${S.escapeHtml(addr)}</td>
                      <td><strong>${cOrders.length}</strong></td>
                      <td><strong style="color:var(--purple);">${S.money(cTotal)}</strong></td>
                      <td>
                        <button type="button" class="btn btn-soft btn-sm" data-filter-phone="${S.escapeHtml(c.phone)}">Ver Pedidos</button>
                      </td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      `
      }
    `;
  }

  function bindDashboardEvents() {
    mainEl.querySelectorAll("[data-atab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.tab = btn.dataset.atab;
        renderDashboard();
      });
    });

    const autoToggle = document.getElementById("autoRefreshToggle");
    if (autoToggle) {
      autoToggle.addEventListener("change", () => {
        state.autoRefresh = autoToggle.checked;
        startAutoRefresh();
      });
    }

    const csvBtn = document.getElementById("exportCsvBtn");
    if (csvBtn) csvBtn.addEventListener("click", exportCsv);

    const orderSearch = document.getElementById("adminOrderSearch");
    if (orderSearch) {
      orderSearch.addEventListener("input", () => {
        state.search = orderSearch.value.trim();
        renderDashboard();
        const fresh = document.getElementById("adminOrderSearch");
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(fresh.value.length, fresh.value.length);
        }
      });
    }

    const custSearch = document.getElementById("adminCustSearch");
    if (custSearch) {
      custSearch.addEventListener("input", () => {
        state.customerSearch = custSearch.value.trim();
        renderDashboard();
        const fresh = document.getElementById("adminCustSearch");
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(fresh.value.length, fresh.value.length);
        }
      });
    }

    mainEl.querySelectorAll("[data-sf]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.statusFilter = btn.dataset.sf;
        renderDashboard();
      });
    });

    const clearFiltersBtn = document.getElementById("clearAdminFiltersBtn");
    if (clearFiltersBtn) {
      clearFiltersBtn.addEventListener("click", () => {
        state.statusFilter = "todos";
        state.search = "";
        renderDashboard();
      });
    }

    mainEl.querySelectorAll("[data-set-st]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setOrderStatus(btn.dataset.oid, btn.dataset.setSt);
      });
    });

    mainEl.querySelectorAll("[data-print-oid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ord = state.orders.find((o) => o.id === btn.dataset.printOid);
        if (ord) printKitchenTicket(ord);
      });
    });

    mainEl.querySelectorAll("[data-del-oid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        pendingDeleteId = btn.dataset.delOid;
        document.getElementById("deleteOrderText").textContent = `Tem certeza que deseja excluir permanentemente o pedido #${pendingDeleteId}?`;
        document.getElementById("deleteOrderModal").classList.remove("hidden");
      });
    });

    mainEl.querySelectorAll("[data-filter-phone]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.tab = "pedidos";
        state.statusFilter = "todos";
        state.search = btn.dataset.filterPhone;
        renderDashboard();
      });
    });
  }

  // ---- Global Modal & Header Events ----
  refreshBtn.addEventListener("click", () => fetchAdminData(state.pin, false).catch((e) => showToast(e.message)));

  lockBtn.addEventListener("click", () => {
    sessionStorage.removeItem(SESSION_PIN_KEY);
    state.pin = "";
    state.unlocked = false;
    renderPinGate();
    showToast("Painel bloqueado.");
  });

  pinBtn.addEventListener("click", () => {
    document.getElementById("pinFormError").classList.add("hidden");
    document.getElementById("changePinForm").reset();
    document.getElementById("pinModal").classList.remove("hidden");
  });

  document.getElementById("closePinModalBtn").addEventListener("click", () => {
    document.getElementById("pinModal").classList.add("hidden");
  });

  document.getElementById("changePinForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("pinFormError");
    errEl.classList.add("hidden");
    const cur = document.getElementById("currentPinInput").value.trim();
    const next = document.getElementById("newPinInput").value.trim();

    if (next.length < 4) {
      errEl.textContent = "O novo PIN deve ter pelo menos 4 caracteres.";
      errEl.classList.remove("hidden");
      return;
    }

    const mode = S.getBackendMode();
    if (mode === "supabase") {
      try {
        const res = await S.callCloudRpc("brisa_admin_change_pin", {
          p_current_pin: cur,
          p_new_pin: next
        });
        if (!res || !res.ok) {
          errEl.textContent = res?.error || "Não foi possível alterar o PIN.";
          errEl.classList.remove("hidden");
          return;
        }
      } catch (err) {
        errEl.textContent = err.message || "Erro ao alterar o PIN na nuvem.";
        errEl.classList.remove("hidden");
        return;
      }
    } else if (mode === "local-server") {
      const res = await fetch("/api/admin/pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPin: cur, newPin: next })
      });
      const data = await res.json();
      if (!res.ok) {
        errEl.textContent = data.error || "Não foi possível alterar o PIN.";
        errEl.classList.remove("hidden");
        return;
      }
    } else {
      if (cur !== getLocalPin()) {
        errEl.textContent = "PIN atual incorreto.";
        errEl.classList.remove("hidden");
        return;
      }
      localStorage.setItem(LOCAL_PIN_KEY, next);
    }

    state.pin = next;
    sessionStorage.setItem(SESSION_PIN_KEY, next);
    document.getElementById("pinModal").classList.add("hidden");
    showToast("PIN alterado com sucesso!");
  });

  document.getElementById("cancelDeleteOrderBtn").addEventListener("click", () => {
    pendingDeleteId = null;
    document.getElementById("deleteOrderModal").classList.add("hidden");
  });

  document.getElementById("confirmDeleteOrderBtn").addEventListener("click", async () => {
    const id = pendingDeleteId;
    pendingDeleteId = null;
    document.getElementById("deleteOrderModal").classList.add("hidden");
    if (id) await deleteOrder(id);
  });

  // Boot
  updateSyncBadge();
  if (state.pin) {
    fetchAdminData(state.pin, true).catch(() => renderPinGate());
  } else {
    renderPinGate();
  }
})();

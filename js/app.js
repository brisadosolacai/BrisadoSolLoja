/**
 * Brisa do Sol Açaí — Controlador SPA do Aplicativo Web
 * Rotas: #inicio, #cardapio, #montar, #premium, #carrinho, #pedidos, #conta
 */
(function () {
  const D = window.BRISA_DATA;
  const S = window.BRISA_STORAGE;

  const mainEl = document.getElementById("appMain");
  let toastTimer = null;
  let pendingExtraCb = null;

  // Estados persistentes em memória entre renderizações de cada aba
  const ui = {
    catalog: { category: "todos", search: "", sort: "featured" },
    builder: {
      line: "trad",
      sizeKey: "200",
      qty: 1,
      cremes: ["Açaí"],
      acompTrad: [],
      acompGour: [],
      recheio: [],
      frutas: [],
      cobertura: []
    },
    premium: {
      cupId: D.PREMIUM_CUPS[0].id,
      useCustomBase: false,
      customCream: D.CREAMS.find((c) => c !== "Açaí"),
      extras: [],
      qty: 1
    },
    cartMode: "delivery",
    ordersFilter: "todos"
  };

  // =========================================================================
  // Utilidades UI: Toast, Máscara de Telefone, Modais e Drawer
  // =========================================================================
  function showToast(msg) {
    const el = document.getElementById("brisaToast");
    if (!el) return;
    el.innerHTML = `<span class="toast-dot">✓</span><span>${S.escapeHtml(msg)}</span>`;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
  }

  function attachPhoneMask(input) {
    if (!input || input.dataset.masked) return;
    input.dataset.masked = "1";
    input.addEventListener("input", () => {
      input.value = S.formatPhone(input.value);
    });
  }

  function navigate(hash) {
    if (window.location.hash === hash) {
      renderCurrentRoute();
    } else {
      window.location.hash = hash;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function parseRoute() {
    const raw = (window.location.hash || "#inicio").replace(/^#/, "");
    const parts = raw.split("/").filter(Boolean);
    return { view: parts[0] || "inicio", p1: parts[1] || "", p2: parts[2] || "" };
  }

  // ---- Top Bar & Account Dropdown ----
  function syncChrome() {
    const account = S.getCurrentAccount();
    const orders = S.getOrders();
    const { count } = S.getCartTotals();
    const { view } = parseRoute();

    // Active nav highlight (desktop & mobile bottom nav)
    document.querySelectorAll("[data-nav]").forEach((el) => {
      el.classList.toggle("active", el.dataset.nav === view);
    });

    // Cart badge
    const topBadge = document.getElementById("topCartBadge");
    if (topBadge) {
      topBadge.textContent = count;
      topBadge.classList.toggle("has-items", count > 0);
    }

    // Orders badges
    const navOrdersCount = document.getElementById("navOrdersCount");
    const mobileOrdersBadge = document.getElementById("mobileOrdersBadge");
    if (navOrdersCount) {
      navOrdersCount.textContent = orders.length;
      navOrdersCount.classList.toggle("hidden", orders.length === 0);
    }
    if (mobileOrdersBadge) {
      mobileOrdersBadge.textContent = orders.length;
      mobileOrdersBadge.classList.toggle("hidden", orders.length === 0);
    }

    // Account trigger & dropdown
    const trigger = document.getElementById("accountTriggerBtn");
    const dropdown = document.getElementById("accountDropdown");
    const mobileAccountLabel = document.getElementById("mobileAccountLabel");

    if (account) {
      trigger.className = "account-pill-btn";
      trigger.innerHTML = `
        <span class="avatar-dot">${S.escapeHtml(S.getInitials(account.name))}</span>
        <span>${S.escapeHtml(S.firstName(account.name))}</span>
      `;
      if (mobileAccountLabel) mobileAccountLabel.textContent = S.firstName(account.name);

      dropdown.innerHTML = `
        <div class="account-dd-head">
          <strong>${S.escapeHtml(account.name)}</strong>
          <span>${S.escapeHtml(S.formatPhone(account.phone))}</span>
        </div>
        <button type="button" class="account-dd-btn" data-dd-go="#conta">
          <span>Minha Conta</span><span>›</span>
        </button>
        <button type="button" class="account-dd-btn" data-dd-go="#pedidos">
          <span>Meus Pedidos</span><span class="nav-order-pill">${orders.length}</span>
        </button>
        <button type="button" class="account-dd-btn" data-dd-go="#carrinho">
          <span>Carrinho</span><span>${count}</span>
        </button>
        <button type="button" class="account-dd-btn logout" id="ddLogoutBtn">
          <span>Sair da conta</span><span>⎋</span>
        </button>
      `;

      dropdown.querySelectorAll("[data-dd-go]").forEach((btn) => {
        btn.addEventListener("click", () => {
          dropdown.classList.remove("open");
          navigate(btn.dataset.ddGo);
        });
      });

      const logoutBtn = document.getElementById("ddLogoutBtn");
      if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
          dropdown.classList.remove("open");
          S.logout();
          showToast("Você saiu da conta.");
          renderCurrentRoute();
        });
      }
    } else {
      trigger.className = "account-pill-btn guest";
      trigger.textContent = "Entrar / Cadastrar";
      dropdown.classList.remove("open");
      dropdown.innerHTML = "";
      if (mobileAccountLabel) mobileAccountLabel.textContent = "Conta";
    }

    renderCartDrawer();
  }

  // ---- Floating Cart Drawer ----
  function openCartDrawer() {
    renderCartDrawer();
    document.getElementById("floatingCartDrawer").classList.add("open");
    document.getElementById("floatingBackdrop").classList.add("open");
    document.body.classList.add("no-scroll");
  }

  function closeCartDrawer() {
    document.getElementById("floatingCartDrawer").classList.remove("open");
    document.getElementById("floatingBackdrop").classList.remove("open");
    document.body.classList.remove("no-scroll");
  }

  function renderCartDrawer() {
    const body = document.getElementById("drawerBody");
    const footer = document.getElementById("drawerFooter");
    const countLabel = document.getElementById("drawerCountLabel");
    const subEl = document.getElementById("drawerSubtotal");
    const cart = S.getCart();
    const { count, subtotal } = S.getCartTotals();

    countLabel.textContent = `${count} ${count === 1 ? "item" : "itens"}`;

    if (!cart.length) {
      footer.classList.add("hidden");
      body.innerHTML = `
        <div class="empty-state-box" style="margin-top:20px;">
          <h3>Sacola vazia</h3>
          <p>Escolha um Copo Trufado 400ml ou monte o seu Açaí do seu jeito.</p>
          <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">
            <a href="#montar" class="btn btn-pink btn-sm" data-close-drawer>Montar Açaí</a>
            <a href="#premium" class="btn btn-purple-outline btn-sm" data-close-drawer>Linha Premium</a>
          </div>
        </div>
      `;
      body.querySelectorAll("[data-close-drawer]").forEach((a) => a.addEventListener("click", closeCartDrawer));
      return;
    }

    footer.classList.remove("hidden");
    subEl.textContent = S.money(subtotal);

    body.innerHTML = cart
      .map(
        (item) => `
      <div class="drawer-item">
        <div class="drawer-item-thumb" style="background:${S.escapeHtml(item.tileBg)}">
          <img src="${S.escapeHtml(item.image)}" alt="${S.escapeHtml(item.name)}">
        </div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;gap:8px;">
            <strong style="font-size:0.9rem;">${S.escapeHtml(item.name)}</strong>
            <button type="button" style="border:none;background:none;font-size:1.2rem;color:var(--text-muted);" data-dr-rm="${S.escapeHtml(item.uid)}" aria-label="Remover">×</button>
          </div>
          ${item.details.length ? `<p style="font-size:0.76rem;color:var(--text-muted);margin:3px 0 8px;">${S.escapeHtml(item.details.slice(0, 2).join(" • "))}</p>` : ""}
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div class="qty-pill qty-pill-sm">
              <button type="button" data-dr-qty="${S.escapeHtml(item.uid)}" data-d="-1">−</button>
              <span>${item.qty}</span>
              <button type="button" data-dr-qty="${S.escapeHtml(item.uid)}" data-d="1">+</button>
            </div>
            <strong style="color:var(--pink);font-size:0.94rem;">${S.money(item.unitPrice * item.qty)}</strong>
          </div>
        </div>
      </div>
    `
      )
      .join("");

    body.querySelectorAll("[data-dr-qty]").forEach((btn) => {
      btn.addEventListener("click", () => S.updateCartQty(btn.dataset.drQty, Number(btn.dataset.d)));
    });
    body.querySelectorAll("[data-dr-rm]").forEach((btn) => {
      btn.addEventListener("click", () => S.removeFromCart(btn.dataset.drRm));
    });
  }

  // ---- Auth Modal (Cadastro / Login) ----
  function openAuthModal(defaultTab = "register") {
    const modal = document.getElementById("authModal");
    modal.classList.remove("hidden");
    document.body.classList.add("no-scroll");
    switchAuthTab(defaultTab);
    document.getElementById("authModalError").classList.add("hidden");
  }

  function closeAuthModal() {
    document.getElementById("authModal").classList.add("hidden");
    document.body.classList.remove("no-scroll");
  }

  function switchAuthTab(tab) {
    document.querySelectorAll("[data-auth-tab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.authTab === tab);
    });
    document.getElementById("authRegisterForm").classList.toggle("hidden", tab !== "register");
    document.getElementById("authLoginForm").classList.toggle("hidden", tab !== "login");
    document.getElementById("authModalError").classList.add("hidden");
  }

  // ---- Receipt Modal ----
  function openReceiptModal(order, isNew) {
    const modal = document.getElementById("receiptModal");
    const title = document.getElementById("receiptTitle");
    const sub = document.getElementById("receiptSubtitle");
    const content = document.getElementById("receiptContent");

    title.textContent = isNew ? `Pedido #${order.id} Registrado!` : `Comprovante #${order.id}`;
    sub.textContent = isNew
      ? "Seu pedido já está salvo na sua conta. Clique abaixo para enviar no WhatsApp da loja."
      : `Registrado em ${S.formatDateTime(order.createdAt)}`;

    const waUrl = S.getWhatsAppUrl(order);

    content.innerHTML = `
      <div class="receipt-box">
        <div class="receipt-line"><span>Cliente:</span><strong>${S.escapeHtml(order.customerName)}</strong></div>
        <div class="receipt-line"><span>Telefone:</span><strong>${S.escapeHtml(S.formatPhone(order.phone))}</strong></div>
        <div class="receipt-line"><span>Modalidade:</span><strong>${order.mode === "delivery" ? "Delivery" : "Retirada no Local"}</strong></div>
        ${order.mode === "delivery" ? `<div class="receipt-line"><span>Endereço:</span><strong>${S.escapeHtml(order.address)}${order.neighborhood ? " - " + S.escapeHtml(order.neighborhood) : ""}</strong></div>` : ""}
        <div class="receipt-line"><span>Pagamento:</span><strong>${S.escapeHtml(order.payment)}</strong></div>
        <hr style="border:none;border-top:1px dashed #d3c6df;margin:10px 0;">
        ${order.items
          .map(
            (i) => `
          <div style="margin-bottom:8px;">
            <div class="receipt-line"><strong>${i.qty}x ${S.escapeHtml(i.name)}</strong><strong>${S.money(i.unitPrice * i.qty)}</strong></div>
            ${i.details.length ? `<div style="font-size:0.78rem;color:var(--text-muted);">${S.escapeHtml(i.details.join(" • "))}</div>` : ""}
          </div>
        `
          )
          .join("")}
        <hr style="border:none;border-top:1px dashed #d3c6df;margin:10px 0;">
        <div class="receipt-line" style="font-size:1.05rem;"><strong>Total dos produtos</strong><strong style="color:var(--pink);">${S.money(order.subtotal)}</strong></div>
      </div>

      <div style="display:flex;flex-direction:column;gap:10px;">
        <a href="${waUrl}" target="_blank" rel="noopener" class="btn btn-green btn-full">Enviar Pedido no WhatsApp →</a>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <button type="button" class="btn btn-soft btn-sm" id="receiptCopyBtn">Copiar Resumo</button>
          <button type="button" class="btn btn-purple-outline btn-sm" id="receiptOrdersBtn">Ver Meus Pedidos</button>
        </div>
      </div>
    `;

    document.getElementById("receiptCopyBtn").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(S.buildWhatsAppOrderMessage(order));
        showToast("Resumo do pedido copiado!");
      } catch {
        showToast("Não foi possível copiar automaticamente.");
      }
    });

    document.getElementById("receiptOrdersBtn").addEventListener("click", () => {
      modal.classList.add("hidden");
      document.body.classList.remove("no-scroll");
      navigate("#pedidos");
    });

    modal.classList.remove("hidden");
    document.body.classList.add("no-scroll");
  }

  // ---- Extra (+ R$ 2,00) Confirmation Modal ----
  function openExtraModal(msg, onConfirm) {
    document.getElementById("extraModalMsg").textContent = msg;
    pendingExtraCb = onConfirm;
    document.getElementById("extraModal").classList.remove("hidden");
  }

  function closeExtraModal() {
    document.getElementById("extraModal").classList.add("hidden");
    pendingExtraCb = null;
  }

  // ---- Product Card Helper ----
  function renderProductCard(product) {
    const wished = S.isFavorite(product.id);
    const isDirect = product.actionType === "premium" || product.actionType === "garrafa";
    return `
      <article class="product-card">
        <div class="product-thumb" style="background:${S.escapeHtml(product.tileBg)}">
          <button type="button" class="wishlist-btn ${wished ? "active" : ""}" data-fav-id="${S.escapeHtml(product.id)}" data-fav-name="${S.escapeHtml(product.name)}" aria-label="Favoritar ${S.escapeHtml(product.name)}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="${wished ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
          </button>
          ${product.badge ? `<span class="product-pill-badge">${S.escapeHtml(product.badge)}</span>` : ""}
          <a href="${S.escapeHtml(product.route)}">
            <img src="${S.escapeHtml(product.image)}" alt="${S.escapeHtml(product.name)}" loading="lazy">
          </a>
        </div>
        <div class="product-card-body">
          <div class="product-head-row">
            <h3><a href="${S.escapeHtml(product.route)}">${S.escapeHtml(product.name)}</a></h3>
            <span class="product-rating">★ ${S.escapeHtml(product.rating)}</span>
          </div>
          <p class="product-short-desc">${S.escapeHtml(product.shortDesc)}</p>
          <div class="product-foot-row">
            <span class="product-price">${S.money(product.price)}</span>
            <button type="button" class="circle-cart-btn" data-quick-add="${S.escapeHtml(product.id)}" title="${isDirect ? "Adicionar ao carrinho" : "Personalizar"}" aria-label="${isDirect ? "Adicionar ao carrinho" : "Personalizar"}">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function bindProductCards(scope) {
    scope.querySelectorAll("[data-fav-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const added = await S.toggleFavorite(btn.dataset.favId);
        btn.classList.toggle("active", added);
        const svg = btn.querySelector("svg");
        if (svg) svg.setAttribute("fill", added ? "currentColor" : "none");
        showToast(added ? `"${btn.dataset.favName}" salvo nos favoritos!` : `"${btn.dataset.favName}" removido dos favoritos.`);
      });
    });

    scope.querySelectorAll("[data-quick-add]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = D.CATALOG.find((p) => p.id === btn.dataset.quickAdd);
        if (!item) return;
        if (item.actionType === "premium") {
          S.addToCart({
            productId: item.id,
            name: `Copo Trufado ${item.name}`,
            size: "400 ml",
            image: item.image,
            tileBg: item.tileBg,
            unitPrice: item.price,
            qty: 1,
            details: ["Base padrão: Açaí"]
          });
          showToast(`Copo Trufado ${item.name} adicionado!`);
          openCartDrawer();
        } else if (item.actionType === "garrafa") {
          S.addToCart({
            productId: item.id,
            name: "Açaí na Garrafa 400 ml",
            size: "400 ml",
            image: item.image,
            tileBg: item.tileBg,
            unitPrice: item.price,
            qty: 1,
            details: ["Açaí + Leite em Pó + Leite Condensado"]
          });
          showToast("Açaí na Garrafa 400 ml adicionado!");
          openCartDrawer();
        } else {
          navigate(item.route);
        }
      });
    });
  }

  // =========================================================================
  // VIEW 1: INÍCIO (#inicio)
  // =========================================================================
  function renderHomeView() {
    const account = S.getCurrentAccount();
    const orders = S.getOrders();
    const lastOrder = orders[0] || null;
    const premiumItems = D.CATALOG.filter((p) => p.category === "premium");
    const bestSellers = ["trad-300", "gour-500", "acai-garrafa-400", "milk-shake-400"]
      .map((id) => D.CATALOG.find((p) => p.id === id))
      .filter(Boolean);

    mainEl.innerHTML = `
      <div class="app-view">
        <!-- Barra de boas-vindas da conta -->
        <div class="welcome-user-bar">
          <div class="container welcome-user-inner">
            ${
              account
                ? `
              <div class="welcome-left">
                <span class="avatar-dot" style="width:40px;height:40px;font-size:0.9rem;">${S.escapeHtml(S.getInitials(account.name))}</span>
                <div>
                  <strong>Olá, ${S.escapeHtml(S.firstName(account.name))}!</strong>
                  <span>${orders.length} ${orders.length === 1 ? "pedido registrado" : "pedidos registrados"} • ${S.escapeHtml(S.formatPhone(account.phone))}</span>
                </div>
              </div>
              <div class="welcome-actions">
                ${lastOrder ? `<button type="button" class="btn btn-pink btn-sm" id="homeRepeatLastBtn">🔁 Repetir último pedido (#${S.escapeHtml(lastOrder.id)})</button>` : ""}
                <a href="#pedidos" class="btn btn-soft btn-sm">Meus Pedidos</a>
                <a href="#conta" class="btn btn-purple-outline btn-sm">Minha Conta</a>
              </div>
            `
                : `
              <div class="welcome-left">
                <span class="avatar-dot" style="width:38px;height:38px;background:var(--purple-soft);color:var(--purple);">👤</span>
                <div>
                  <strong>Crie sua conta rápida em 10 segundos</strong>
                  <span>Cadastre nome e telefone para salvar seu endereço e registrar todos os seus pedidos.</span>
                </div>
              </div>
              <div class="welcome-actions">
                <button type="button" class="btn btn-pink btn-sm" id="homeOpenRegisterBtn">Criar Conta</button>
                <button type="button" class="btn btn-soft btn-sm" id="homeOpenLoginBtn">Já tenho conta</button>
              </div>
            `
            }
          </div>
        </div>

        <!-- Hero -->
        <section class="hero-banner">
          <div class="container hero-grid">
            <div>
              <div class="eyebrow-rule">Sabor que vem da Praia</div>
              <h1 class="hero-title">Açaí <span>Artesanal</span> &amp; Copos <span>Trufados</span></h1>
              <p class="hero-subtitle">
                Peça pelo nosso aplicativo web: monte seu Açaí Tradicional ou Gourmet, escolha um Copo Trufado da <strong>Linha Premium 400ml</strong> e acompanhe todos os seus pedidos na sua conta.
              </p>
              <div class="hero-cta-row">
                <a href="#cardapio" class="btn btn-purple btn-lg">Explorar Cardápio →</a>
                <a href="#montar" class="btn btn-pink btn-lg">Montar meu Açaí</a>
              </div>
              <div class="hero-trust-strip">
                <div class="hero-stat"><strong>A partir de R$ 8,00</strong><span>200ml, 300ml e 500ml</span></div>
                <div class="hero-stat"><strong>9 Sabores de Creme</strong><span>Acréscimos por R$ 2,00</span></div>
                <div class="hero-stat"><strong>Retirada ou Delivery</strong><span>Pedidos salvos na conta</span></div>
              </div>
            </div>
            <div class="hero-visual">
              <div class="hero-image-card">
                <img src="assets/images/hero-acai-splash.jpg" alt="Copo de Açaí artesanal Brisa do Sol">
                <div class="hero-float-badge badge-top">
                  <span class="float-badge-icon">★</span>
                  <div><strong>Linha Premium</strong><span>Copo Trufado 400ml</span></div>
                </div>
                <div class="hero-float-badge badge-bottom">
                  <span class="float-badge-icon purple">✓</span>
                  <div><strong>Histórico de Pedidos</strong><span>Repita em 1 clique</span></div>
                </div>
              </div>
            </div>
          </div>
          <svg class="hero-wave" viewBox="0 0 1440 68" preserveAspectRatio="none" aria-hidden="true">
            <path fill="#FFFFFF" d="M0,44 C90,12 180,12 270,42 C360,68 450,68 540,42 C630,12 720,12 810,42 C900,68 990,68 1080,42 C1170,12 1260,12 1350,42 C1395,56 1420,60 1440,56 L1440,68 L0,68 Z"/>
          </svg>
        </section>

        <!-- Categorias -->
        <section class="section section-white">
          <div class="container">
            <div class="section-heading">
              <h2>Explore Nossas <span>Categorias</span></h2>
              <p>Escolha a sua linha preferida e personalize cada detalhe do seu pedido.</p>
            </div>
            <div class="categories-grid">
              ${D.CATEGORIES.map(
                (c) => `
                <a href="${c.route}" class="category-card">
                  <img src="${c.image}" alt="${c.shortName}" loading="lazy">
                  <div class="category-floating-bar">
                    <div><strong>${c.shortName}</strong><span>${c.tagline}</span></div>
                    <span class="category-arrow">→</span>
                  </div>
                </a>
              `
              ).join("")}
            </div>
          </div>
        </section>

        <!-- Linha Premium -->
        <section class="section section-pastel">
          <div class="container">
            <div class="section-heading">
              <h2>Linha Premium <span>Copo Trufado</span></h2>
              <p>5 sabores exclusivos de 400 ml generosamente trufados. Base padrão Açaí (outros cremes sob encomenda com 1 dia de antecedência).</p>
            </div>
            <div class="products-grid-5" id="homePremiumGrid">
              ${premiumItems.map(renderProductCard).join("")}
            </div>
            <div style="text-align:center;margin-top:30px;">
              <a href="#premium" class="btn btn-purple">Personalizar Base &amp; Extras da Linha Premium →</a>
            </div>
          </div>
        </section>

        <!-- Banner Roxo Destaque -->
        <section class="promo-purple-band">
          <div class="container promo-grid">
            <div>
              <span class="promo-tag">✦ Exclusivo Brisa do Sol</span>
              <h2>Tentação de <span>Pistache</span> &amp; Copos Trufados!</h2>
              <p>Ferrero Rocher, Supremo Maracujá, Leitinho Gold, Delícia de Abacaxi (R$ 22,00) e Tentação de Pistache (R$ 25,00). Peça agora e acumule seus pedidos na sua conta!</p>
              <a href="#premium/tentacao-de-pistache" class="btn btn-pink btn-lg">Pedir Tentação de Pistache →</a>
            </div>
            <div class="promo-image-frame">
              <img src="assets/images/premium-pistache.jpg" alt="Copo Trufado Tentação de Pistache 400ml" loading="lazy">
            </div>
          </div>
        </section>

        <!-- Mais Pedidos -->
        <section class="section section-white">
          <div class="container">
            <div class="section-heading">
              <h2>Mais <span>Pedidos</span> da Casa</h2>
              <p>Combos Tradicional, Gourmet, Açaí na Garrafa 400 ml e Milk Shake 400 ml.</p>
            </div>
            <div class="products-grid-4" id="homeBestGrid">
              ${bestSellers.map(renderProductCard).join("")}
            </div>
          </div>
        </section>
      </div>
    `;

    bindProductCards(mainEl);

    const regBtn = document.getElementById("homeOpenRegisterBtn");
    const logBtn = document.getElementById("homeOpenLoginBtn");
    const repBtn = document.getElementById("homeRepeatLastBtn");
    if (regBtn) regBtn.addEventListener("click", () => openAuthModal("register"));
    if (logBtn) logBtn.addEventListener("click", () => openAuthModal("login"));
    if (repBtn && lastOrder) {
      repBtn.addEventListener("click", () => {
        S.reorderItems(lastOrder.id);
        showToast(`Itens do pedido #${lastOrder.id} adicionados ao carrinho!`);
        navigate("#carrinho");
      });
    }
  }

  // =========================================================================
  // VIEW 2: CARDÁPIO (#cardapio)
  // =========================================================================
  function renderCatalogView(initialCat) {
    if (initialCat && ["todos", "premium", "tradicional", "gourmet", "especiais"].includes(initialCat)) {
      ui.catalog.category = initialCat;
    }

    const cats = [
      { id: "todos", label: `Todos (${D.CATALOG.length})` },
      { id: "premium", label: "Linha Premium (5)" },
      { id: "tradicional", label: "Açaí Tradicional (3)" },
      { id: "gourmet", label: "Açaí Gourmet (3)" },
      { id: "especiais", label: "Garrafa & Milk Shake (2)" }
    ];

    mainEl.innerHTML = `
      <div class="app-view">
        <section class="sub-banner">
          <div class="container">
            <h1>Nosso Cardápio</h1>
            <nav class="breadcrumb-pill"><a href="#inicio">Início</a><span class="sep">/</span><span>Cardápio</span></nav>
          </div>
        </section>
        <section class="section-tight section-white">
          <div class="container">
            <div class="shop-toolbar">
              <div class="pill-search">
                <input type="search" id="catSearchInput" value="${S.escapeHtml(ui.catalog.search)}" placeholder="Buscar no cardápio...">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              </div>
              <span id="catResultsLabel" style="font-size:0.9rem;color:var(--text-muted);"></span>
              <select id="catSortSelect" class="sort-select" aria-label="Ordenar">
                <option value="featured" ${ui.catalog.sort === "featured" ? "selected" : ""}>Ordenação Padrão</option>
                <option value="price-asc" ${ui.catalog.sort === "price-asc" ? "selected" : ""}>Menor Preço</option>
                <option value="price-desc" ${ui.catalog.sort === "price-desc" ? "selected" : ""}>Maior Preço</option>
                <option value="name-asc" ${ui.catalog.sort === "name-asc" ? "selected" : ""}>Nome (A – Z)</option>
              </select>
            </div>

            <div class="filter-pills-row" id="catFilterPills">
              ${cats
                .map(
                  (c) => `<button type="button" class="filter-pill ${ui.catalog.category === c.id ? "active" : ""}" data-cat="${c.id}">${c.label}</button>`
                )
                .join("")}
            </div>

            <div class="products-grid-4" id="catProductsGrid"></div>
          </div>
        </section>
      </div>
    `;

    function paintCatalog() {
      let list = D.CATALOG.filter((p) => {
        if (ui.catalog.category !== "todos" && p.category !== ui.catalog.category) return false;
        if (ui.catalog.search) {
          const q = ui.catalog.search.toLowerCase();
          if (!`${p.name} ${p.categoryLabel} ${p.shortDesc}`.toLowerCase().includes(q)) return false;
        }
        return true;
      });
      if (ui.catalog.sort === "price-asc") list.sort((a, b) => a.price - b.price);
      if (ui.catalog.sort === "price-desc") list.sort((a, b) => b.price - a.price);
      if (ui.catalog.sort === "name-asc") list.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

      document.getElementById("catResultsLabel").textContent = `Exibindo ${list.length} de ${D.CATALOG.length} produtos`;
      const grid = document.getElementById("catProductsGrid");
      if (!list.length) {
        grid.innerHTML = `<div class="empty-state-box" style="grid-column:1/-1;"><h3>Nenhum produto encontrado</h3><p>Tente outro termo de busca ou categoria.</p></div>`;
        return;
      }
      grid.innerHTML = list.map(renderProductCard).join("");
      bindProductCards(grid);
    }

    document.getElementById("catSearchInput").addEventListener("input", (e) => {
      ui.catalog.search = e.target.value.trim();
      paintCatalog();
    });
    document.getElementById("catSortSelect").addEventListener("change", (e) => {
      ui.catalog.sort = e.target.value;
      paintCatalog();
    });
    document.querySelectorAll("#catFilterPills [data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.catalog.category = btn.dataset.cat;
        document.querySelectorAll("#catFilterPills [data-cat]").forEach((b) => b.classList.toggle("active", b === btn));
        paintCatalog();
      });
    });

    paintCatalog();
  }

  // =========================================================================
  // VIEW 3: MONTAR AÇAÍ (#montar)
  // =========================================================================
  const BUILDER_META = {
    trad: { title: "Açaí Tradicional", desc: "Escolha o tamanho, cremes, acompanhamentos tradicionais e cobertura inclusa.", image: "assets/images/hero-acai.jpg", tileBg: "#F7F2F7" },
    gour: { title: "Açaí Gourmet", desc: "Inclui acompanhamentos tradicionais e gourmet, 1 recheio nobre, 1 cobertura e 1 fruta fresca.", image: "assets/images/acai-gourmet.jpg", tileBg: "#FFFAF4" },
    garrafa: { title: "Açaí na Garrafa 400 ml", desc: "Açaí + leite em pó + leite condensado na garrafa de 400 ml por R$ 13,00.", image: "assets/images/acai-garrafa.jpg", tileBg: "#F7F2F7", size: "400 ml", price: 13.0 },
    milkshake: { title: "Milk Shake 400 ml", desc: "Escolha qualquer um dos nossos 9 sabores de creme e sua cobertura preferida por R$ 13,00.", image: "assets/images/milkshake.jpg", tileBg: "#FFEEEE", size: "400 ml", price: 13.0 }
  };

  function getBuilderSize() {
    if (ui.builder.line === "trad" || ui.builder.line === "gour") {
      return D.BUILDER_SIZES[ui.builder.line].find((s) => s.sizeKey === ui.builder.sizeKey) || D.BUILDER_SIZES[ui.builder.line][0];
    }
    return null;
  }

  function getBuilderLimits() {
    const s = getBuilderSize();
    if (s) return s.limits;
    if (ui.builder.line === "milkshake") return { cremes: 1, acomp: 0, recheio: 0, frutas: 0, cobertura: 1 };
    return { cremes: 0, acomp: 0, recheio: 0, frutas: 0, cobertura: 0 };
  }

  function calcBuilderPricing() {
    const b = ui.builder;
    const lim = getBuilderLimits();
    const s = getBuilderSize();
    const base = s ? s.price : 13.0;
    let extra = 0;

    if (b.line === "trad") {
      extra += Math.max(0, b.cremes.length - lim.cremes);
      extra += Math.max(0, b.acompTrad.length - lim.acomp);
      extra += b.acompGour.length + b.recheio.length + b.frutas.length;
      extra += Math.max(0, b.cobertura.length - lim.cobertura);
    } else if (b.line === "gour") {
      extra += Math.max(0, b.cremes.length - lim.cremes);
      extra += Math.max(0, b.acompTrad.length + b.acompGour.length - lim.acomp);
      extra += Math.max(0, b.recheio.length - lim.recheio);
      extra += Math.max(0, b.frutas.length - lim.frutas);
      extra += Math.max(0, b.cobertura.length - lim.cobertura);
    } else if (b.line === "milkshake") {
      extra += Math.max(0, b.cremes.length - 1) + Math.max(0, b.cobertura.length - 1);
    } else {
      extra += b.acompTrad.length + b.acompGour.length + b.recheio.length + b.frutas.length + b.cobertura.length;
    }

    return { base, extraCount: extra, extraTotal: extra * D.STORE.extraPrice, unitPrice: base + extra * D.STORE.extraPrice };
  }

  function renderBuilderView(p1, p2) {
    if (p1 && ["trad", "gour", "garrafa", "milkshake"].includes(p1) && ui.builder.line !== p1) {
      ui.builder.line = p1;
      ui.builder.acompTrad = [];
      ui.builder.acompGour = [];
      ui.builder.recheio = [];
      ui.builder.frutas = [];
      ui.builder.cobertura = [];
      ui.builder.cremes = p1 === "garrafa" ? [] : ["Açaí"];
    }
    if (p2 && ["200", "300", "500"].includes(p2)) ui.builder.sizeKey = p2;

    const b = ui.builder;
    const meta = BUILDER_META[b.line];
    const sizeObj = getBuilderSize();
    const limits = getBuilderLimits();
    const pricing = calcBuilderPricing();
    const isCup = b.line === "trad" || b.line === "gour";
    const isGarrafa = b.line === "garrafa";
    const isShake = b.line === "milkshake";

    function buildDetails() {
      const lines = [];
      if (isGarrafa) lines.push("Receita base: Açaí + Leite em Pó + Leite Condensado");
      else if (b.cremes.length) lines.push(`Cremes: ${b.cremes.join(", ")}`);
      const allAcomp = [...b.acompTrad, ...b.acompGour];
      if (allAcomp.length) lines.push(`Acompanhamentos: ${allAcomp.join(", ")}`);
      if (b.recheio.length) lines.push(`Recheio: ${b.recheio.join(", ")}`);
      if (b.frutas.length) lines.push(`Frutas: ${b.frutas.join(", ")}`);
      if (b.cobertura.length) lines.push(`Cobertura: ${b.cobertura.join(", ")}`);
      if (pricing.extraCount > 0) lines.push(`Acréscimos (${pricing.extraCount}x R$ 2,00): + ${S.money(pricing.extraTotal)}`);
      return lines;
    }

    const chipHtml = (list, group, isExtraFn, alwaysPaid) =>
      list
        .map((item) => {
          const idx = b[group].indexOf(item);
          const sel = idx !== -1;
          const isEx = sel && isExtraFn(idx);
          return `
            <button type="button" class="ing-chip ${sel ? "selected" : ""} ${isEx ? "is-extra" : ""}" data-bg="${group}" data-bi="${S.escapeHtml(item)}">
              <span>${S.escapeHtml(item)}</span>
              ${(!sel && alwaysPaid) || isEx ? `<span class="chip-tag">+ R$ 2</span>` : ""}
            </button>
          `;
        })
        .join("");

    const detailsList = buildDetails();

    mainEl.innerHTML = `
      <div class="app-view">
        <section class="sub-banner">
          <div class="container">
            <h1>Montar seu Açaí</h1>
            <nav class="breadcrumb-pill"><a href="#inicio">Início</a><span class="sep">/</span><span>Montar Açaí</span></nav>
          </div>
        </section>
        <section class="section-tight section-white">
          <div class="container">
            <div class="filter-pills-row" style="margin-bottom:28px;">
              ${["trad", "gour", "garrafa", "milkshake"]
                .map((key) => `<button type="button" class="filter-pill ${b.line === key ? "active" : ""}" data-bline="${key}">${BUILDER_META[key].title}</button>`)
                .join("")}
            </div>

            <div class="single-product-grid">
              <div class="gallery-sticky">
                <div class="gallery-shell">
                  <div class="gallery-thumbs">
                    ${["trad", "gour", "garrafa", "milkshake"]
                      .map((key) => `<button type="button" class="thumb-tab ${b.line === key ? "active" : ""}" data-bline="${key}"><img src="${BUILDER_META[key].image}" alt="${BUILDER_META[key].title}"></button>`)
                      .join("")}
                  </div>
                  <div class="gallery-main-box" style="background:${meta.tileBg}">
                    <img src="${meta.image}" alt="${meta.title}">
                  </div>
                </div>
                <div class="live-cup-summary">
                  <h4><span>Resumo do Copo</span><span class="summary-pill">${sizeObj ? sizeObj.size : meta.size}</span></h4>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;">
                    <span class="summary-pill">${meta.title}</span>
                    ${pricing.extraCount > 0 ? `<span class="summary-pill extra">+${pricing.extraCount} extra(s) (${S.money(pricing.extraTotal)})</span>` : `<span class="summary-pill">Sem extras pagos</span>`}
                  </div>
                  <div class="live-summary-lines">
                    ${detailsList.map((l) => `<div>• ${S.escapeHtml(l)}</div>`).join("")}
                  </div>
                  <div class="live-summary-total">
                    <span>Total unitário</span>
                    <strong>${S.money(pricing.unitPrice)}</strong>
                  </div>
                </div>
              </div>

              <div>
                <h2 style="font-size:1.9rem;font-weight:800;margin-bottom:6px;">${sizeObj ? `${meta.title} — ${sizeObj.size}` : meta.title}</h2>
                <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:8px;">
                  <strong style="font-size:1.75rem;color:var(--purple);">${S.money(pricing.unitPrice)}</strong>
                  <span style="font-size:0.84rem;color:var(--pink);font-weight:700;">• Acréscimo de qualquer ingrediente: R$ 2,00</span>
                </div>
                <p style="color:var(--text-body);font-size:0.93rem;margin-bottom:18px;">${meta.desc}</p>

                ${
                  isCup
                    ? `
                  <div class="config-block">
                    <div class="config-block-head"><h3>Escolha o Tamanho</h3><span class="limit-badge">Combos &amp; Tamanhos</span></div>
                    <div class="size-options-grid">
                      ${D.BUILDER_SIZES[b.line]
                        .map(
                          (s) => `
                        <button type="button" class="size-option-btn ${s.sizeKey === b.sizeKey ? "selected" : ""}" data-bsize="${s.sizeKey}">
                          <span class="size-ml">${s.size}</span>
                          <span class="size-price">${S.money(s.price)}</span>
                          <span class="size-rules">${s.summary}</span>
                        </button>
                      `
                        )
                        .join("")}
                    </div>
                  </div>`
                    : ""
                }

                ${
                  isGarrafa
                    ? `<div class="obs-banner"><span class="obs-icon">✓</span><div><strong>Receita Oficial 400 ml:</strong> Açaí + Leite em Pó + Leite Condensado por R$ 13,00. Opcionalmente acrescente extras (+ R$ 2,00 cada) abaixo.</div></div>`
                    : `
                  <div class="config-block">
                    <div class="config-block-head">
                      <h3>1. Escolha o seu Creme</h3>
                      <span class="limit-badge ${b.cremes.length > limits.cremes ? "over" : ""}">${b.cremes.length} / ${limits.cremes} incluso(s)</span>
                    </div>
                    <div class="chips-wrap">${chipHtml(D.CREAMS, "cremes", (idx) => idx >= limits.cremes, false)}</div>
                  </div>`
                }

                ${
                  !isShake
                    ? `
                  <div class="config-block">
                    <div class="config-block-head">
                      <h3>2. Acompanhamentos</h3>
                      <span class="limit-badge ${(b.line === "gour" ? b.acompTrad.length + b.acompGour.length > limits.acomp : b.acompTrad.length > limits.acomp || b.acompGour.length > 0) ? "over" : ""}">
                        ${b.line === "gour" ? `${b.acompTrad.length + b.acompGour.length} / ${limits.acomp} inclusos` : b.line === "trad" ? `${b.acompTrad.length} / ${limits.acomp} trad. inclusos` : "Extras (+ R$ 2,00)"}
                      </span>
                    </div>
                    <p class="sub-group-label">Tradicional</p>
                    <div class="chips-wrap">${chipHtml(D.TOPPINGS_TRAD, "acompTrad", (idx) => (isGarrafa ? true : idx >= limits.acomp), isGarrafa)}</div>
                    <p class="sub-group-label">${b.line === "gour" ? "Gourmet (inclusos no limite)" : "Gourmet (+ R$ 2,00 cada)"}</p>
                    <div class="chips-wrap">${chipHtml(D.TOPPINGS_GOURMET, "acompGour", (idx) => (b.line === "gour" ? b.acompTrad.length + idx >= limits.acomp : true), b.line !== "gour")}</div>
                  </div>

                  <div class="config-block">
                    <div class="config-block-head">
                      <h3>3. Adicionais — Recheio (Gourmet)</h3>
                      <span class="limit-badge ${b.recheio.length > limits.recheio ? "over" : ""}">${limits.recheio ? `${b.recheio.length} / ${limits.recheio} incluso` : "Opcional (+ R$ 2,00)"}</span>
                    </div>
                    <div class="chips-wrap">${chipHtml(D.FILLINGS, "recheio", (idx) => idx >= limits.recheio, limits.recheio === 0)}</div>
                  </div>

                  <div class="config-block">
                    <div class="config-block-head">
                      <h3>Frutas Frescas</h3>
                      <span class="limit-badge ${b.frutas.length > limits.frutas ? "over" : ""}">${limits.frutas ? `${b.frutas.length} / ${limits.frutas} inclusa` : "Opcional (+ R$ 2,00)"}</span>
                    </div>
                    <div class="chips-wrap">${chipHtml(D.FRUITS, "frutas", (idx) => idx >= limits.frutas, limits.frutas === 0)}</div>
                  </div>`
                    : ""
                }

                <div class="config-block">
                  <div class="config-block-head">
                    <h3>Coberturas / Caldas</h3>
                    <span class="limit-badge ${b.cobertura.length > limits.cobertura ? "over" : ""}">${limits.cobertura ? `${b.cobertura.length} / ${limits.cobertura} inclusa` : "Opcional (+ R$ 2,00)"}</span>
                  </div>
                  <div class="chips-wrap">${chipHtml(D.SYRUPS, "cobertura", (idx) => idx >= limits.cobertura, limits.cobertura === 0)}</div>
                </div>

                <div class="add-bar">
                  <div class="qty-pill">
                    <button type="button" id="bQtyMinus">−</button>
                    <span>${b.qty}</span>
                    <button type="button" id="bQtyPlus">+</button>
                  </div>
                  <button type="button" class="btn btn-pink btn-lg" id="bAddCartBtn" style="flex:1;">
                    Adicionar ao Carrinho • ${S.money(pricing.unitPrice * b.qty)} →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    `;

    mainEl.querySelectorAll("[data-bline]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextLine = btn.dataset.bline;
        ui.builder.line = nextLine;
        ui.builder.qty = 1;
        ui.builder.acompTrad = [];
        ui.builder.acompGour = [];
        ui.builder.recheio = [];
        ui.builder.frutas = [];
        ui.builder.cobertura = [];
        ui.builder.cremes = nextLine === "garrafa" ? [] : ["Açaí"];
        renderBuilderView();
      });
    });

    mainEl.querySelectorAll("[data-bsize]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.builder.sizeKey = btn.dataset.bsize;
        renderBuilderView();
      });
    });

    mainEl.querySelectorAll("[data-bg]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const grp = btn.dataset.bg;
        const val = btn.dataset.bi;
        if (b[grp].includes(val)) {
          b[grp] = b[grp].filter((x) => x !== val);
          renderBuilderView();
          return;
        }
        let extraMsg = "";
        if (grp === "cremes" && b.cremes.length >= limits.cremes) extraMsg = `Limite de ${limits.cremes} creme(s) atingido. Adicionar "${val}" por + R$ 2,00?`;
        if (grp === "acompTrad") {
          const used = b.line === "gour" ? b.acompTrad.length + b.acompGour.length : b.acompTrad.length;
          if (used >= limits.acomp) extraMsg = `Adicionar "${val}" como acréscimo por + R$ 2,00?`;
        }
        if (grp === "acompGour") {
          if (b.line !== "gour") extraMsg = `"${val}" é acompanhamento Gourmet. Adicionar como extra por + R$ 2,00?`;
          else if (b.acompTrad.length + b.acompGour.length >= limits.acomp) extraMsg = `Limite de acompanhamentos atingido. Adicionar "${val}" por + R$ 2,00?`;
        }
        if (grp === "recheio" && (limits.recheio === 0 || b.recheio.length >= limits.recheio)) extraMsg = `Adicionar recheio "${val}" por + R$ 2,00?`;
        if (grp === "frutas" && (limits.frutas === 0 || b.frutas.length >= limits.frutas)) extraMsg = `Adicionar fruta "${val}" por + R$ 2,00?`;
        if (grp === "cobertura" && (limits.cobertura === 0 || b.cobertura.length >= limits.cobertura)) extraMsg = `Adicionar cobertura "${val}" por + R$ 2,00?`;

        if (extraMsg) {
          openExtraModal(extraMsg, () => {
            b[grp].push(val);
            renderBuilderView();
          });
        } else {
          b[grp].push(val);
          renderBuilderView();
        }
      });
    });

    document.getElementById("bQtyMinus").addEventListener("click", () => {
      b.qty = Math.max(1, b.qty - 1);
      renderBuilderView();
    });
    document.getElementById("bQtyPlus").addEventListener("click", () => {
      b.qty += 1;
      renderBuilderView();
    });
    document.getElementById("bAddCartBtn").addEventListener("click", () => {
      if (!isGarrafa && b.cremes.length === 0) {
        showToast("Escolha pelo menos 1 sabor de creme!");
        return;
      }
      S.addToCart({
        productId: sizeObj ? sizeObj.id : b.line,
        name: sizeObj ? `${meta.title} ${sizeObj.size}` : meta.title,
        size: sizeObj ? sizeObj.size : meta.size,
        image: meta.image,
        tileBg: meta.tileBg,
        unitPrice: pricing.unitPrice,
        qty: b.qty,
        details: buildDetails()
      });
      showToast(`${sizeObj ? `${meta.title} ${sizeObj.size}` : meta.title} adicionado ao carrinho!`);
      openCartDrawer();
    });
  }

  // =========================================================================
  // VIEW 4: LINHA PREMIUM (#premium)
  // =========================================================================
  function renderPremiumView(slug) {
    if (slug) {
      const found = D.PREMIUM_CUPS.find((c) => c.slug === slug);
      if (found) ui.premium.cupId = found.id;
    }

    const p = ui.premium;
    const cup = D.PREMIUM_CUPS.find((c) => c.id === p.cupId) || D.PREMIUM_CUPS[0];
    const altCreams = D.CREAMS.filter((c) => c !== "Açaí");
    const extrasPool = ["Leite em Pó", "Granola", "Paçoca", "Bis", "Ovomaltine", "Gotas de Chocolate", "Banana", "Uva", "Leite Condensado"];
    const unitPrice = cup.price + p.extras.length * D.STORE.extraPrice;

    mainEl.innerHTML = `
      <div class="app-view">
        <section class="sub-banner">
          <div class="container">
            <h1>Linha Premium Trufado</h1>
            <nav class="breadcrumb-pill"><a href="#inicio">Início</a><span class="sep">/</span><span>Copo Trufado 400ml</span></nav>
          </div>
        </section>
        <section class="section-tight section-white">
          <div class="container">
            <div class="obs-banner">
              <span class="obs-icon">!</span>
              <div><strong>OBS Linha Premium (400 ml):</strong> Base padrão: <strong>Açaí</strong>. Outros sabores de creme disponíveis <strong>sob encomenda (1 dia de antecedência)</strong>.</div>
            </div>

            <div class="single-product-grid">
              <div class="gallery-sticky">
                <div class="gallery-shell">
                  <div class="gallery-thumbs">
                    ${D.PREMIUM_CUPS.map((c) => `<button type="button" class="thumb-tab ${c.id === cup.id ? "active" : ""}" data-pcup="${c.id}"><img src="${c.image}" alt="${c.name}"></button>`).join("")}
                  </div>
                  <div class="gallery-main-box" style="background:${cup.tileBg}">
                    <img src="${cup.image}" alt="Copo Trufado ${cup.name}">
                  </div>
                </div>
              </div>

              <div>
                <h2 style="font-size:1.9rem;font-weight:800;margin-bottom:6px;">Copo Trufado ${S.escapeHtml(cup.name)}</h2>
                <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:10px;">
                  <strong style="font-size:1.75rem;color:var(--purple);">${S.money(unitPrice)}</strong>
                  <span style="font-size:0.84rem;color:var(--pink);font-weight:700;">• 400 ml generosamente trufado</span>
                </div>
                <p style="color:var(--text-body);font-size:0.94rem;margin-bottom:16px;">${S.escapeHtml(cup.fullDesc)}</p>

                <div class="config-block">
                  <div class="config-block-head"><h3>1. Sabor do Copo Trufado</h3><span class="limit-badge">5 Sabores</span></div>
                  <div class="chips-wrap">
                    ${D.PREMIUM_CUPS.map((c) => `<button type="button" class="ing-chip ${c.id === cup.id ? "selected" : ""}" data-pcup="${c.id}"><span>${c.name}</span><span class="chip-tag">${S.money(c.price)}</span></button>`).join("")}
                  </div>
                </div>

                <div class="config-block">
                  <div class="config-block-head"><h3>2. Base de Creme</h3><span class="limit-badge ${p.useCustomBase ? "over" : ""}">${p.useCustomBase ? "Sob Encomenda (1 dia)" : "Pronta Entrega"}</span></div>
                  <div class="base-choice-grid">
                    <button type="button" class="base-choice-btn ${!p.useCustomBase ? "active" : ""}" id="pBaseDefault"><strong>Base Padrão: Açaí</strong><span>Pronto na hora</span></button>
                    <button type="button" class="base-choice-btn ${p.useCustomBase ? "active" : ""}" id="pBaseCustom"><strong>Outro Sabor de Creme</strong><span>Encomenda (1 dia)</span></button>
                  </div>
                  ${
                    p.useCustomBase
                      ? `<div style="margin-top:12px;"><p class="sub-group-label">Escolha o creme da base:</p><div class="chips-wrap">${altCreams
                          .map((cr) => `<button type="button" class="ing-chip ${p.customCream === cr ? "selected" : ""}" data-pcream="${S.escapeHtml(cr)}">${S.escapeHtml(cr)}</button>`)
                          .join("")}</div></div>`
                      : ""
                  }
                </div>

                <div class="config-block">
                  <div class="config-block-head"><h3>3. Acréscimos Opcionais</h3><span class="limit-badge">+ R$ 2,00 cada</span></div>
                  <div class="chips-wrap">
                    ${extrasPool
                      .map((ex) => {
                        const on = p.extras.includes(ex);
                        return `<button type="button" class="ing-chip ${on ? "selected is-extra" : ""}" data-pex="${S.escapeHtml(ex)}"><span>${S.escapeHtml(ex)}</span><span class="chip-tag">+ R$ 2</span></button>`;
                      })
                      .join("")}
                  </div>
                </div>

                <div class="add-bar">
                  <div class="qty-pill">
                    <button type="button" id="pQtyMinus">−</button>
                    <span>${p.qty}</span>
                    <button type="button" id="pQtyPlus">+</button>
                  </div>
                  <button type="button" class="btn btn-pink btn-lg" id="pAddBtn" style="flex:1;">
                    Adicionar ao Carrinho • ${S.money(unitPrice * p.qty)} →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section class="section section-pastel">
          <div class="container">
            <div class="section-heading"><h2>Todos os <span>5 Sabores</span> Premium</h2></div>
            <div class="products-grid-5" id="premAllCards">
              ${D.CATALOG.filter((i) => i.category === "premium").map(renderProductCard).join("")}
            </div>
          </div>
        </section>
      </div>
    `;

    bindProductCards(document.getElementById("premAllCards"));
    mainEl.querySelectorAll("[data-pcup]").forEach((btn) => {
      btn.addEventListener("click", () => {
        p.cupId = btn.dataset.pcup;
        p.qty = 1;
        renderPremiumView();
      });
    });
    document.getElementById("pBaseDefault").addEventListener("click", () => {
      p.useCustomBase = false;
      renderPremiumView();
    });
    document.getElementById("pBaseCustom").addEventListener("click", () => {
      p.useCustomBase = true;
      renderPremiumView();
    });
    mainEl.querySelectorAll("[data-pcream]").forEach((btn) => {
      btn.addEventListener("click", () => {
        p.customCream = btn.dataset.pcream;
        renderPremiumView();
      });
    });
    mainEl.querySelectorAll("[data-pex]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.dataset.pex;
        p.extras = p.extras.includes(val) ? p.extras.filter((x) => x !== val) : [...p.extras, val];
        renderPremiumView();
      });
    });
    document.getElementById("pQtyMinus").addEventListener("click", () => {
      p.qty = Math.max(1, p.qty - 1);
      renderPremiumView();
    });
    document.getElementById("pQtyPlus").addEventListener("click", () => {
      p.qty += 1;
      renderPremiumView();
    });
    document.getElementById("pAddBtn").addEventListener("click", () => {
      const details = [p.useCustomBase ? `Base de creme: ${p.customCream} (Sob encomenda — 1 dia)` : "Base padrão: Açaí"];
      if (p.extras.length) details.push(`Acréscimos (+ R$ 2,00 cada): ${p.extras.join(", ")}`);
      S.addToCart({
        productId: cup.id,
        name: `Copo Trufado ${cup.name}`,
        size: "400 ml",
        image: cup.image,
        tileBg: cup.tileBg,
        unitPrice,
        qty: p.qty,
        details,
        isAdvanceOrder: p.useCustomBase
      });
      showToast(`Copo Trufado ${cup.name} adicionado!`);
      openCartDrawer();
    });
  }

  // =========================================================================
  // VIEW 5: CARRINHO (#carrinho — Estilo IceDelights + Registro na Conta)
  // =========================================================================
  function renderCartView() {
    const cart = S.getCart();
    const { count, subtotal } = S.getCartTotals();
    const account = S.getCurrentAccount();

    mainEl.innerHTML = `
      <div class="app-view">
        <section class="sub-banner">
          <div class="container">
            <h1>Carrinho de Compras</h1>
            <nav class="breadcrumb-pill"><a href="#inicio">Início</a><span class="sep">/</span><span>Carrinho</span></nav>
          </div>
        </section>

        <section class="section-tight section-white">
          <div class="container">
            <div class="cart-page-grid">
              <div>
                <div class="cart-table-head-bar">
                  <h2>Carrinho de Compras</h2>
                  <strong>(${String(count).padStart(2, "0")} ${count === 1 ? "Item" : "Itens"})</strong>
                </div>

                ${
                  cart.length === 0
                    ? `
                  <div class="empty-state-box">
                    <h3>Seu carrinho está vazio</h3>
                    <p>Adicione produtos do cardápio ou repita um pedido salvo na sua conta.</p>
                    <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
                      <a href="#montar" class="btn btn-pink">Montar meu Açaí</a>
                      <a href="#premium" class="btn btn-purple">Linha Premium</a>
                      <a href="#pedidos" class="btn btn-soft">Meus Pedidos</a>
                    </div>
                  </div>
                `
                    : `
                  <div class="cart-col-labels">
                    <span>Detalhes do Produto</span><span>Preço</span><span>Quantidade</span><span>Total</span><span></span>
                  </div>
                  ${cart
                    .map(
                      (item) => `
                    <div class="cart-row">
                      <div class="cart-prod-cell">
                        <div class="cart-thumb-box" style="background:${S.escapeHtml(item.tileBg)}">
                          <img src="${S.escapeHtml(item.image)}" alt="${S.escapeHtml(item.name)}">
                        </div>
                        <div class="cart-prod-meta">
                          <h4>${S.escapeHtml(item.name)}</h4>
                          <div class="cart-prod-details">
                            ${item.size ? `<span><strong>Tamanho:</strong> ${S.escapeHtml(item.size)}</span>` : ""}
                            ${item.details.map((d) => `<span>${S.escapeHtml(d)}</span>`).join("")}
                          </div>
                        </div>
                      </div>
                      <div class="cart-unit-price">${S.money(item.unitPrice)}</div>
                      <div>
                        <div class="qty-pill qty-pill-sm">
                          <button type="button" data-cqty="${S.escapeHtml(item.uid)}" data-d="-1">−</button>
                          <span>${item.qty}</span>
                          <button type="button" data-cqty="${S.escapeHtml(item.uid)}" data-d="1">+</button>
                        </div>
                      </div>
                      <div class="cart-line-total">${S.money(item.unitPrice * item.qty)}</div>
                      <div>
                        <button type="button" class="cart-remove-circle" data-crm="${S.escapeHtml(item.uid)}" aria-label="Remover">×</button>
                      </div>
                    </div>
                  `
                    )
                    .join("")}
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-top:20px;flex-wrap:wrap;gap:12px;">
                    <a href="#cardapio" style="font-weight:700;color:var(--purple);">← Continuar Comprando</a>
                    <button type="button" id="cartClearAllBtn" style="border:none;background:none;color:var(--text-muted);text-decoration:underline;font-weight:600;">Esvaziar carrinho</button>
                  </div>
                `
                }
              </div>

              <!-- Order Summary Card com Registro Automático na Conta -->
              <aside class="order-summary-card">
                <h3>Resumo do Pedido</h3>

                ${
                  account
                    ? `
                  <div class="account-autofill-pill">
                    <span>✓ Conta ativa: <strong>${S.escapeHtml(S.firstName(account.name))}</strong></span>
                    <button type="button" id="cartSwitchAccBtn">Trocar</button>
                  </div>
                `
                    : `
                  <div class="account-autofill-pill">
                    <span>Já tem conta? Preencha automático</span>
                    <button type="button" id="cartLoginAccBtn">Entrar</button>
                  </div>
                `
                }

                <div class="delivery-toggle">
                  <button type="button" class="${ui.cartMode === "delivery" ? "active" : ""}" data-cmode="delivery">🛵 Delivery</button>
                  <button type="button" class="${ui.cartMode === "retirada" ? "active" : ""}" data-cmode="retirada">🛍️ Retirada</button>
                </div>

                <div class="form-error hidden" id="cartFormError"></div>

                <form id="cartCheckoutForm" class="form-stack" novalidate>
                  <div class="field-group">
                    <label for="coName">Seu nome *</label>
                    <input type="text" id="coName" value="${S.escapeHtml(account?.name || "")}" placeholder="Ex: Maria Clara" required>
                  </div>
                  <div class="field-group">
                    <label for="coPhone">Seu telefone / WhatsApp *</label>
                    <input type="tel" id="coPhone" value="${S.escapeHtml(account ? S.formatPhone(account.phone) : "")}" placeholder="(84) 99999-9999" maxlength="16" required>
                  </div>

                  <div id="coDeliveryFields" class="${ui.cartMode === "delivery" ? "" : "hidden"}">
                    <div class="field-group" style="margin-bottom:10px;">
                      <label for="coAddress">Endereço de entrega (Rua e nº) *</label>
                      <input type="text" id="coAddress" value="${S.escapeHtml(account?.address || "")}" placeholder="Ex: Rua das Flores, 120">
                    </div>
                    <div class="field-group" style="margin-bottom:10px;">
                      <label for="coNeighborhood">Bairro</label>
                      <input type="text" id="coNeighborhood" value="${S.escapeHtml(account?.neighborhood || "")}" placeholder="Ex: Centro">
                    </div>
                    <div class="field-group">
                      <label for="coReference">Referência</label>
                      <input type="text" id="coReference" value="${S.escapeHtml(account?.reference || "")}" placeholder="Ex: Próximo à praça">
                    </div>
                  </div>

                  <div class="field-group">
                    <label for="coPayment">Forma de pagamento</label>
                    <select id="coPayment">
                      <option value="Pix">Pix</option>
                      <option value="Cartão de Crédito/Débito">Cartão de Crédito/Débito</option>
                      <option value="Dinheiro">Dinheiro</option>
                    </select>
                  </div>

                  <div class="field-group hidden" id="coChangeGroup">
                    <label for="coChange">Troco para quanto?</label>
                    <input type="text" id="coChange" placeholder="Ex: R$ 50,00">
                  </div>

                  <div class="field-group">
                    <label for="coNotes">Observações</label>
                    <textarea id="coNotes" rows="2" placeholder="Opcional..."></textarea>
                  </div>

                  <label class="check-row">
                    <input type="checkbox" id="coSaveAddress" checked>
                    <span>Salvar dados e registrar pedido na minha conta</span>
                  </label>

                  <div class="summary-totals-box">
                    <div class="summary-row"><span>Subtotal</span><strong>${S.money(subtotal)}</strong></div>
                    <div class="summary-row"><span>${ui.cartMode === "delivery" ? "Entrega (Delivery)" : "Retirada no Local"}</span><strong>${ui.cartMode === "delivery" ? "A combinar" : "Grátis"}</strong></div>
                    <div class="summary-grand-total"><span>Total Geral</span><strong>${S.money(subtotal)}</strong></div>
                  </div>

                  <button type="submit" class="btn btn-pink btn-full btn-lg">Registrar e Enviar no WhatsApp →</button>
                </form>
              </aside>
            </div>
          </div>
        </section>
      </div>
    `;

    attachPhoneMask(document.getElementById("coPhone"));

    mainEl.querySelectorAll("[data-cqty]").forEach((btn) => {
      btn.addEventListener("click", () => {
        S.updateCartQty(btn.dataset.cqty, Number(btn.dataset.d));
        renderCartView();
      });
    });
    mainEl.querySelectorAll("[data-crm]").forEach((btn) => {
      btn.addEventListener("click", () => {
        S.removeFromCart(btn.dataset.crm);
        renderCartView();
      });
    });
    const clearBtn = document.getElementById("cartClearAllBtn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        S.clearCart();
        renderCartView();
      });
    }

    mainEl.querySelectorAll("[data-cmode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.cartMode = btn.dataset.cmode;
        renderCartView();
      });
    });

    const loginAccBtn = document.getElementById("cartLoginAccBtn");
    const switchAccBtn = document.getElementById("cartSwitchAccBtn");
    if (loginAccBtn) loginAccBtn.addEventListener("click", () => openAuthModal("login"));
    if (switchAccBtn) switchAccBtn.addEventListener("click", () => openAuthModal("login"));

    document.getElementById("coPayment").addEventListener("change", (e) => {
      document.getElementById("coChangeGroup").classList.toggle("hidden", e.target.value !== "Dinheiro");
    });

    document.getElementById("cartCheckoutForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errBox = document.getElementById("cartFormError");
      errBox.classList.add("hidden");

      try {
        const order = await S.createOrder({
          customerName: document.getElementById("coName").value,
          phone: document.getElementById("coPhone").value,
          mode: ui.cartMode,
          address: document.getElementById("coAddress").value,
          neighborhood: document.getElementById("coNeighborhood").value,
          reference: document.getElementById("coReference").value,
          payment: document.getElementById("coPayment").value,
          changeFor: document.getElementById("coChange").value,
          notes: document.getElementById("coNotes").value,
          saveAddress: document.getElementById("coSaveAddress").checked
        });

        showToast(`Pedido #${order.id} salvo na sua conta!`);
        renderCartView();
        openReceiptModal(order, true);
      } catch (err) {
        errBox.textContent = err.message || "Verifique os campos obrigatórios.";
        errBox.classList.remove("hidden");
      }
    });
  }

  // =========================================================================
  // VIEW 6: MEUS PEDIDOS (#pedidos)
  // =========================================================================
  function renderOrdersView() {
    const account = S.getCurrentAccount();
    const allOrders = S.getOrders();

    if (!account) {
      mainEl.innerHTML = `
        <div class="app-view">
          <section class="sub-banner">
            <div class="container">
              <h1>Meus Pedidos</h1>
              <nav class="breadcrumb-pill"><a href="#inicio">Início</a><span class="sep">/</span><span>Meus Pedidos</span></nav>
            </div>
          </section>
          <section class="section-tight section-white">
            <div class="container">
              <div class="auth-gate-card">
                <h2>Acesse seus Pedidos</h2>
                <p>Informe seu nome e telefone para criar sua conta ou entre com o telefone já cadastrado para consultar e repetir pedidos anteriores.</p>
                <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-pink" id="ordersGateRegBtn">Criar Conta Rápida</button>
                  <button type="button" class="btn btn-purple-outline" id="ordersGateLogBtn">Já tenho conta</button>
                </div>
              </div>
            </div>
          </section>
        </div>
      `;
      document.getElementById("ordersGateRegBtn").addEventListener("click", () => openAuthModal("register"));
      document.getElementById("ordersGateLogBtn").addEventListener("click", () => openAuthModal("login"));
      return;
    }

    const STATUS_MAP = {
      enviado: { cls: "enviado", label: "● Recebido / Enviado" },
      preparando: { cls: "preparando", label: "🥣 Em Preparo" },
      saiu: { cls: "saiu", label: "🛵 Pronto / Saiu p/ Entrega" },
      concluido: { cls: "concluido", label: "✓ Concluído" },
      cancelado: { cls: "cancelado", label: "✕ Cancelado" }
    };

    const isActiveStatus = (st) => st === "enviado" || st === "preparando" || st === "saiu";

    const filtered = allOrders.filter((o) => {
      if (ui.ordersFilter === "todos") return true;
      if (ui.ordersFilter === "enviado") return isActiveStatus(o.status);
      return o.status === ui.ordersFilter;
    });

    const totalSpent = allOrders
      .filter((o) => o.status !== "cancelado")
      .reduce((acc, o) => acc + Number(o.subtotal || 0), 0);

    mainEl.innerHTML = `
      <div class="app-view">
        <section class="sub-banner">
          <div class="container">
            <h1>Meus Pedidos</h1>
            <nav class="breadcrumb-pill"><a href="#inicio">Início</a><span class="sep">/</span><span>Meus Pedidos</span></nav>
          </div>
        </section>

        <section class="section-tight section-white">
          <div class="container">
            <div class="kpi-grid-3">
              <div class="kpi-tile"><span>Conta vinculada</span><strong style="font-size:1.1rem;">${S.escapeHtml(account.name)}</strong><div style="font-size:0.8rem;color:var(--text-muted);">${S.escapeHtml(S.formatPhone(account.phone))}</div></div>
              <div class="kpi-tile"><span>Total de Pedidos</span><strong>${allOrders.length}</strong></div>
              <div class="kpi-tile"><span>Valor Total Pedido</span><strong class="pink">${S.money(totalSpent)}</strong></div>
            </div>

            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:22px;">
              <div class="filter-pills-row" style="margin-bottom:0;">
                <button type="button" class="filter-pill ${ui.ordersFilter === "todos" ? "active" : ""}" data-of="todos">Todos (${allOrders.length})</button>
                <button type="button" class="filter-pill ${ui.ordersFilter === "enviado" ? "active" : ""}" data-of="enviado">Em andamento (${allOrders.filter((o) => isActiveStatus(o.status)).length})</button>
                <button type="button" class="filter-pill ${ui.ordersFilter === "concluido" ? "active" : ""}" data-of="concluido">Concluídos (${allOrders.filter((o) => o.status === "concluido").length})</button>
              </div>
              <a href="#montar" class="btn btn-pink btn-sm">+ Novo Pedido</a>
            </div>

            ${
              filtered.length === 0
                ? `
              <div class="empty-state-box">
                <h3>Nenhum pedido registrado ${ui.ordersFilter !== "todos" ? "neste filtro" : "ainda"}</h3>
                <p>Assim que você finalizar um pedido no carrinho, ele aparecerá automaticamente aqui com todos os detalhes para repetir quando quiser.</p>
                <a href="#cardapio" class="btn btn-purple">Ver Cardápio</a>
              </div>
            `
                : `
              <div class="orders-list">
                ${filtered
                  .map(
                    (order) => `
                  <article class="order-card">
                    <div class="order-card-top">
                      <div class="order-code-wrap">
                        <span class="order-code">#${S.escapeHtml(order.id)}</span>
                        <span class="order-date">${S.escapeHtml(S.formatDateTime(order.createdAt))}</span>
                      </div>
                      <span class="status-badge ${(STATUS_MAP[order.status] || STATUS_MAP.enviado).cls}">
                        ${(STATUS_MAP[order.status] || STATUS_MAP.enviado).label}
                      </span>
                    </div>

                    <div class="order-items-preview">
                      ${order.items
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
                            </div>
                          </div>
                          <strong>${S.money(item.unitPrice * item.qty)}</strong>
                        </div>
                      `
                        )
                        .join("")}
                    </div>

                    <div class="order-card-bottom">
                      <div class="order-meta-pills">
                        <span class="meta-chip">${order.mode === "delivery" ? "🛵 Delivery" : "🛍️ Retirada"}</span>
                        <span class="meta-chip">💳 ${S.escapeHtml(order.payment)}</span>
                        <span class="order-total-tag">${S.money(order.subtotal)}</span>
                      </div>
                      <div class="order-actions-row">
                        <button type="button" class="btn btn-pink btn-sm" data-reorder="${S.escapeHtml(order.id)}">🔁 Pedir Novamente</button>
                        <button type="button" class="btn btn-soft btn-sm" data-receipt="${S.escapeHtml(order.id)}">Comprovante / WhatsApp</button>
                        ${
                          isActiveStatus(order.status)
                            ? `<button type="button" class="btn btn-purple-outline btn-sm" data-done="${S.escapeHtml(order.id)}">✓ Marcar Recebido</button>`
                            : ""
                        }
                      </div>
                    </div>
                  </article>
                `
                  )
                  .join("")}
              </div>
            `
            }
          </div>
        </section>
      </div>
    `;

    mainEl.querySelectorAll("[data-of]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.ordersFilter = btn.dataset.of;
        renderOrdersView();
      });
    });

    mainEl.querySelectorAll("[data-reorder]").forEach((btn) => {
      btn.addEventListener("click", () => {
        S.reorderItems(btn.dataset.reorder);
        showToast(`Pedido #${btn.dataset.reorder} adicionado novamente ao carrinho!`);
        navigate("#carrinho");
      });
    });

    mainEl.querySelectorAll("[data-receipt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const order = allOrders.find((o) => o.id === btn.dataset.receipt);
        if (order) openReceiptModal(order, false);
      });
    });

    mainEl.querySelectorAll("[data-done]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await S.updateOrderStatus(btn.dataset.done, "concluido");
        showToast(`Pedido #${btn.dataset.done} marcado como recebido!`);
        renderOrdersView();
      });
    });
  }

  // =========================================================================
  // VIEW 7: MINHA CONTA (#conta — Conta Pequena: Nome, Telefone, Endereço, Favoritos)
  // =========================================================================
  function renderAccountView() {
    const account = S.getCurrentAccount();

    if (!account) {
      mainEl.innerHTML = `
        <div class="app-view">
          <section class="sub-banner">
            <div class="container">
              <h1>Minha Conta</h1>
              <nav class="breadcrumb-pill"><a href="#inicio">Início</a><span class="sep">/</span><span>Minha Conta</span></nav>
            </div>
          </section>
          <section class="section-tight section-white">
            <div class="container">
              <div class="auth-gate-card">
                <h2>Crie sua Conta Pequena</h2>
                <p>Sem senhas complicadas: cadastre apenas seu <strong>nome</strong> e <strong>telefone</strong> para registrar todos os seus pedidos e salvar seu endereço de entrega.</p>
                <div class="auth-tabs" id="inlineAuthTabs">
                  <button type="button" class="active" data-ia="reg">Criar Conta</button>
                  <button type="button" data-ia="log">Já tenho conta</button>
                </div>
                <div class="form-error hidden" id="inlineAuthErr"></div>

                <form id="inlineRegForm" class="form-stack" style="text-align:left;">
                  <div class="field-group">
                    <label for="irName">Nome completo *</label>
                    <input type="text" id="irName" placeholder="Ex: João Pedro" required>
                  </div>
                  <div class="field-group">
                    <label for="irPhone">Telefone / WhatsApp com DDD *</label>
                    <input type="tel" id="irPhone" placeholder="(84) 99999-9999" maxlength="16" required>
                  </div>
                  <div class="field-group">
                    <label for="irAddress">Endereço para Delivery (opcional)</label>
                    <input type="text" id="irAddress" placeholder="Rua, número e complemento">
                  </div>
                  <button type="submit" class="btn btn-pink btn-full" style="margin-top:6px;">Cadastrar e Entrar →</button>
                </form>

                <form id="inlineLogForm" class="form-stack hidden" style="text-align:left;">
                  <div class="field-group">
                    <label for="ilPhone">Telefone cadastrado *</label>
                    <input type="tel" id="ilPhone" placeholder="(84) 99999-9999" maxlength="16" required>
                  </div>
                  <button type="submit" class="btn btn-purple btn-full" style="margin-top:6px;">Entrar com meu Telefone →</button>
                </form>
              </div>
            </div>
          </section>
        </div>
      `;

      attachPhoneMask(document.getElementById("irPhone"));
      attachPhoneMask(document.getElementById("ilPhone"));

      document.querySelectorAll("#inlineAuthTabs [data-ia]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const isReg = btn.dataset.ia === "reg";
          document.querySelectorAll("#inlineAuthTabs [data-ia]").forEach((b) => b.classList.toggle("active", b === btn));
          document.getElementById("inlineRegForm").classList.toggle("hidden", !isReg);
          document.getElementById("inlineLogForm").classList.toggle("hidden", isReg);
          document.getElementById("inlineAuthErr").classList.add("hidden");
        });
      });

      document.getElementById("inlineRegForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const err = document.getElementById("inlineAuthErr");
        err.classList.add("hidden");
        try {
          const res = await S.registerOrUpdateAccount({
            name: document.getElementById("irName").value,
            phone: document.getElementById("irPhone").value,
            address: document.getElementById("irAddress").value
          });
          showToast(res.isExisting ? `Bem-vindo(a) de volta, ${S.firstName(res.account.name)}!` : `Conta criada para ${S.firstName(res.account.name)}!`);
          renderAccountView();
        } catch (ex) {
          err.textContent = ex.message;
          err.classList.remove("hidden");
        }
      });

      document.getElementById("inlineLogForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const err = document.getElementById("inlineAuthErr");
        err.classList.add("hidden");
        try {
          const res = await S.loginByPhone(document.getElementById("ilPhone").value);
          showToast(`Olá, ${S.firstName(res.account.name)}! Pedidos carregados.`);
          renderAccountView();
        } catch (ex) {
          err.textContent = ex.message;
          err.classList.remove("hidden");
        }
      });
      return;
    }

    const orders = S.getOrders();
    const totalSpent = orders.reduce((acc, o) => acc + Number(o.subtotal || 0), 0);
    const favProducts = S.getFavorites()
      .map((id) => D.CATALOG.find((p) => p.id === id))
      .filter(Boolean);

    mainEl.innerHTML = `
      <div class="app-view">
        <section class="sub-banner">
          <div class="container">
            <h1>Minha Conta</h1>
            <nav class="breadcrumb-pill"><a href="#inicio">Início</a><span class="sep">/</span><span>Minha Conta</span></nav>
          </div>
        </section>

        <section class="section-tight section-white">
          <div class="container account-layout">
            <!-- Cartão de Perfil Lateral -->
            <aside class="profile-card">
              <div class="profile-avatar-lg">${S.escapeHtml(S.getInitials(account.name))}</div>
              <h2>${S.escapeHtml(account.name)}</h2>
              <p class="profile-phone">${S.escapeHtml(S.formatPhone(account.phone))}</p>
              <p class="profile-since">Cliente desde ${S.escapeHtml(S.formatDateShort(account.createdAt))}</p>

              <div class="sync-badge ${S.getBackendMode() !== "device" ? "" : "local"}">
                ${
                  S.getBackendMode() === "supabase"
                    ? "● Sincronizado na Nuvem (Supabase)"
                    : S.getBackendMode() === "local-server"
                    ? "● Sincronizado com servidor local"
                    : "● Salvo neste dispositivo"
                }
              </div>

              <div style="display:flex;flex-direction:column;gap:10px;">
                <a href="#pedidos" class="btn btn-purple btn-full btn-sm">Ver Meus Pedidos (${orders.length})</a>
                <button type="button" class="btn btn-soft btn-full btn-sm" id="accSwitchBtn">Trocar de Conta</button>
                <button type="button" class="btn btn-danger-soft btn-full btn-sm" id="accLogoutBtn">Sair da Conta</button>
              </div>
            </aside>

            <!-- Coluna Principal da Conta -->
            <div>
              <div class="kpi-grid-3">
                <div class="kpi-tile"><span>Pedidos Registrados</span><strong>${orders.length}</strong></div>
                <div class="kpi-tile"><span>Total em Pedidos</span><strong class="pink">${S.money(totalSpent)}</strong></div>
                <div class="kpi-tile"><span>Produtos Favoritos</span><strong>${favProducts.length}</strong></div>
              </div>

              <!-- Editar Dados e Endereço Padrão -->
              <div class="panel-card">
                <div class="panel-card-head">
                  <h3>Meus Dados &amp; Endereço Padrão</h3>
                </div>
                <form id="profileEditForm" class="form-stack">
                  <div class="form-grid-2">
                    <div class="field-group">
                      <label for="peName">Nome completo *</label>
                      <input type="text" id="peName" value="${S.escapeHtml(account.name)}" required>
                    </div>
                    <div class="field-group">
                      <label for="pePhone">Telefone (identificador da conta)</label>
                      <input type="tel" id="pePhone" value="${S.escapeHtml(S.formatPhone(account.phone))}" disabled style="background:var(--bg-soft);color:var(--text-muted);">
                    </div>
                  </div>
                  <div class="form-grid-2">
                    <div class="field-group">
                      <label for="peAddress">Endereço padrão (Rua e nº)</label>
                      <input type="text" id="peAddress" value="${S.escapeHtml(account.address || "")}" placeholder="Ex: Rua das Flores, 120">
                    </div>
                    <div class="field-group">
                      <label for="peNeighborhood">Bairro</label>
                      <input type="text" id="peNeighborhood" value="${S.escapeHtml(account.neighborhood || "")}" placeholder="Ex: Centro">
                    </div>
                  </div>
                  <div class="field-group">
                    <label for="peReference">Ponto de referência</label>
                    <input type="text" id="peReference" value="${S.escapeHtml(account.reference || "")}" placeholder="Ex: Próximo à praça">
                  </div>
                  <div style="margin-top:6px;">
                    <button type="submit" class="btn btn-pink">Salvar Alterações</button>
                  </div>
                </form>
              </div>

              <!-- Favoritos -->
              <div class="panel-card">
                <div class="panel-card-head">
                  <h3>Meus Favoritos</h3>
                  <a href="#cardapio" style="font-size:0.86rem;font-weight:700;color:var(--pink);">Ver cardápio →</a>
                </div>
                ${
                  favProducts.length === 0
                    ? `<p style="color:var(--text-muted);font-size:0.9rem;">Clique no coração ♡ em qualquer produto do cardápio para salvá-lo aqui.</p>`
                    : `<div class="products-grid-3" id="accFavGrid">${favProducts.map(renderProductCard).join("")}</div>`
                }
              </div>
            </div>
          </div>
        </section>
      </div>
    `;

    const favGrid = document.getElementById("accFavGrid");
    if (favGrid) bindProductCards(favGrid);

    document.getElementById("accSwitchBtn").addEventListener("click", () => openAuthModal("login"));
    document.getElementById("accLogoutBtn").addEventListener("click", () => {
      S.logout();
      showToast("Você saiu da sua conta.");
      renderAccountView();
    });

    document.getElementById("profileEditForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await S.registerOrUpdateAccount({
          name: document.getElementById("peName").value,
          phone: account.phone,
          address: document.getElementById("peAddress").value,
          neighborhood: document.getElementById("peNeighborhood").value,
          reference: document.getElementById("peReference").value
        });
        showToast("Dados da conta atualizados com sucesso!");
        renderAccountView();
      } catch (err) {
        showToast(err.message || "Erro ao salvar dados.");
      }
    });
  }

  // =========================================================================
  // Roteamento SPA & Eventos Globais
  // =========================================================================
  function renderCurrentRoute() {
    const { view, p1, p2 } = parseRoute();
    syncChrome();

    switch (view) {
      case "cardapio":
        renderCatalogView(p1);
        break;
      case "montar":
        renderBuilderView(p1, p2);
        break;
      case "premium":
        renderPremiumView(p1);
        break;
      case "carrinho":
        renderCartView();
        break;
      case "pedidos":
        renderOrdersView();
        if (S.isApiEnabled() && S.getCurrentAccount()) {
          S.initSession().then(() => {
            if (parseRoute().view === "pedidos") renderOrdersView();
          });
        }
        break;
      case "conta":
        renderAccountView();
        break;
      default:
        renderHomeView();
    }
  }

  function bindGlobalEvents() {
    window.addEventListener("scroll", () => {
      document.getElementById("appTopbar").classList.toggle("scrolled", window.scrollY > 14);
    }, { passive: true });

    window.addEventListener("hashchange", renderCurrentRoute);
    window.addEventListener("brisa:cart-changed", syncChrome);
    window.addEventListener("brisa:auth-changed", syncChrome);
    window.addEventListener("brisa:orders-changed", syncChrome);

    // Topbar Account Button
    document.getElementById("accountTriggerBtn").addEventListener("click", (e) => {
      e.stopPropagation();
      if (S.getCurrentAccount()) {
        document.getElementById("accountDropdown").classList.toggle("open");
      } else {
        openAuthModal("register");
      }
    });

    document.addEventListener("click", (e) => {
      const wrap = document.getElementById("accountMenuWrap");
      if (wrap && !wrap.contains(e.target)) {
        document.getElementById("accountDropdown").classList.remove("open");
      }
    });

    // Cart Drawer
    document.getElementById("openCartDrawerBtn").addEventListener("click", openCartDrawer);
    document.getElementById("closeCartDrawerBtn").addEventListener("click", closeCartDrawer);
    document.getElementById("floatingBackdrop").addEventListener("click", closeCartDrawer);
    document.getElementById("drawerGoCartBtn").addEventListener("click", closeCartDrawer);

    // Search Modal
    const searchModal = document.getElementById("searchModal");
    const searchInput = document.getElementById("globalSearchInput");
    const searchResults = document.getElementById("globalSearchResults");

    function renderSearch(q) {
      const term = (q || "").trim().toLowerCase();
      const hits = D.CATALOG.filter((p) => !term || `${p.name} ${p.categoryLabel} ${p.shortDesc}`.toLowerCase().includes(term)).slice(0, 6);
      if (!hits.length) {
        searchResults.innerHTML = `<p style="text-align:center;padding:24px;color:var(--text-muted);">Nenhum produto encontrado.</p>`;
        return;
      }
      searchResults.innerHTML = hits
        .map(
          (item) => `
        <a href="${item.route}" class="search-result-row" data-close-search>
          <div class="search-result-thumb" style="background:${item.tileBg}"><img src="${item.image}" alt="${item.name}"></div>
          <div style="flex:1;min-width:0;">
            <strong style="display:block;font-size:0.93rem;">${S.escapeHtml(item.name)}</strong>
            <small style="color:var(--text-muted);">${S.escapeHtml(item.categoryLabel)}</small>
          </div>
          <strong style="color:var(--pink);">${S.money(item.price)}</strong>
        </a>
      `
        )
        .join("");
      searchResults.querySelectorAll("[data-close-search]").forEach((a) => {
        a.addEventListener("click", () => {
          searchModal.classList.add("hidden");
          document.body.classList.remove("no-scroll");
        });
      });
    }

    document.getElementById("openSearchBtn").addEventListener("click", () => {
      searchModal.classList.remove("hidden");
      document.body.classList.add("no-scroll");
      searchInput.value = "";
      renderSearch("");
      setTimeout(() => searchInput.focus(), 60);
    });
    document.getElementById("closeSearchModalBtn").addEventListener("click", () => {
      searchModal.classList.add("hidden");
      document.body.classList.remove("no-scroll");
    });
    searchModal.addEventListener("click", (e) => {
      if (e.target === searchModal) {
        searchModal.classList.add("hidden");
        document.body.classList.remove("no-scroll");
      }
    });
    searchInput.addEventListener("input", () => renderSearch(searchInput.value));

    // Auth Modal Events
    attachPhoneMask(document.getElementById("regPhone"));
    attachPhoneMask(document.getElementById("loginPhone"));

    document.getElementById("closeAuthModalBtn").addEventListener("click", closeAuthModal);
    document.getElementById("authModal").addEventListener("click", (e) => {
      if (e.target.id === "authModal") closeAuthModal();
    });
    document.querySelectorAll("[data-auth-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchAuthTab(btn.dataset.authTab));
    });

    document.getElementById("authRegisterForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const err = document.getElementById("authModalError");
      err.classList.add("hidden");
      try {
        const res = await S.registerOrUpdateAccount({
          name: document.getElementById("regName").value,
          phone: document.getElementById("regPhone").value,
          address: document.getElementById("regAddress").value,
          neighborhood: document.getElementById("regNeighborhood").value
        });
        closeAuthModal();
        showToast(res.isExisting ? `Bem-vindo(a) de volta, ${S.firstName(res.account.name)}!` : `Conta criada para ${S.firstName(res.account.name)}!`);
        renderCurrentRoute();
      } catch (ex) {
        err.textContent = ex.message;
        err.classList.remove("hidden");
      }
    });

    document.getElementById("authLoginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const err = document.getElementById("authModalError");
      err.classList.add("hidden");
      try {
        const res = await S.loginByPhone(document.getElementById("loginPhone").value);
        closeAuthModal();
        showToast(`Olá, ${S.firstName(res.account.name)}! Histórico carregado.`);
        renderCurrentRoute();
      } catch (ex) {
        err.textContent = ex.message;
        err.classList.remove("hidden");
      }
    });

    // Receipt Modal
    document.getElementById("closeReceiptModalBtn").addEventListener("click", () => {
      document.getElementById("receiptModal").classList.add("hidden");
      document.body.classList.remove("no-scroll");
    });

    // Extra Modal
    document.getElementById("extraCancelBtn").addEventListener("click", closeExtraModal);
    document.getElementById("extraConfirmBtn").addEventListener("click", () => {
      const cb = pendingExtraCb;
      closeExtraModal();
      if (typeof cb === "function") cb();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeCartDrawer();
        closeAuthModal();
        closeExtraModal();
        searchModal.classList.add("hidden");
        document.getElementById("receiptModal").classList.add("hidden");
        document.body.classList.remove("no-scroll");
      }
    });
  }

  // Inicialização do App
  bindGlobalEvents();
  S.initSession().then(() => {
    renderCurrentRoute();
  });
})();

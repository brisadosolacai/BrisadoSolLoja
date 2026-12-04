/**
 * Brisa do Sol Açaí — Catálogo Completo de Insumos (42 itens) & Fichas Técnicas dos 15 Produtos do Cardápio
 * Cobre 100% de todos os cremes, acompanhamentos tradicionais e gourmet, recheios,
 * itens da Linha Premium, frutas, coberturas e embalagens (isopor, garrafas e copos trufados).
 */
window.BRISA_FINANCE_CATALOG = (function () {
  const SUPPLY_CATEGORIES = [
    { id: "cremes", label: "Cremes & Bases", icon: "🍨", color: "#683292" },
    { id: "acomp_trad", label: "Acompanhamentos Tradicionais", icon: "🥜", color: "#d97706" },
    { id: "acomp_gour", label: "Acompanhamentos Gourmet", icon: "🍫", color: "#9333ea" },
    { id: "recheios_prem", label: "Recheios Gourmet & Linha Premium", icon: "👑", color: "#F83D8E" },
    { id: "frutas", label: "Frutas Frescas", icon: "🍌", color: "#15803d" },
    { id: "coberturas", label: "Coberturas & Caldas", icon: "🍓", color: "#e11d48" },
    { id: "embalagens", label: "Embalagens & Descartáveis", icon: "📦", color: "#0284c7" },
    { id: "operacional", label: "Operacional & Outros", icon: "⚡", color: "#475569" }
  ];

  // Todos os 42 insumos utilizados em todos os itens presentes no cardápio
  const DEFAULT_SUPPLIES = [
    // 1. Cremes & Bases (11 itens — todos os 10 sabores de creme + base de leite p/ Milk Shake)
    {
      id: "creme-acai",
      category: "cremes",
      name: "Açaí (Creme Base)",
      packLabel: "Caixa / Balde 10 L",
      defaultPrice: 130.0,
      defaultYield: 50,
      portionLabel: "porção 200 ml",
      usedIn: "Tradicional, Gourmet, Garrafas, Milk Shake e Linha Premium"
    },
    {
      id: "creme-ninho",
      category: "cremes",
      name: "Creme de Ninho",
      packLabel: "Caixa / Balde 10 L",
      defaultPrice: 125.0,
      defaultYield: 50,
      portionLabel: "porção 200 ml",
      usedIn: "Todos os itens do cardápio (opção de creme)"
    },
    {
      id: "creme-ninho-trufado",
      category: "cremes",
      name: "Ninho Trufado",
      packLabel: "Caixa / Balde 10 L",
      defaultPrice: 132.0,
      defaultYield: 50,
      portionLabel: "porção 200 ml",
      usedIn: "Todos os itens do cardápio (opção de creme)"
    },
    {
      id: "creme-tapioca",
      category: "cremes",
      name: "Creme de Tapioca",
      packLabel: "Caixa / Balde 10 L",
      defaultPrice: 118.0,
      defaultYield: 50,
      portionLabel: "porção 200 ml",
      usedIn: "Todos os itens do cardápio (opção de creme)"
    },
    {
      id: "creme-cupuacu",
      category: "cremes",
      name: "Creme de Cupuaçu",
      packLabel: "Caixa / Balde 10 L",
      defaultPrice: 128.0,
      defaultYield: 50,
      portionLabel: "porção 200 ml",
      usedIn: "Todos os itens do cardápio (opção de creme)"
    },
    {
      id: "creme-babaloo",
      category: "cremes",
      name: "Creme Babaloo Morango",
      packLabel: "Caixa / Balde 10 L",
      defaultPrice: 115.0,
      defaultYield: 50,
      portionLabel: "porção 200 ml",
      usedIn: "Todos os itens do cardápio (opção de creme)"
    },
    {
      id: "creme-menta",
      category: "cremes",
      name: "Creme Menta com Chocolate",
      packLabel: "Caixa / Balde 10 L",
      defaultPrice: 120.0,
      defaultYield: 50,
      portionLabel: "porção 200 ml",
      usedIn: "Todos os itens do cardápio (opção de creme)"
    },
    {
      id: "creme-abacaxi-suico",
      category: "cremes",
      name: "Creme Abacaxi Suíço",
      packLabel: "Caixa / Balde 10 L",
      defaultPrice: 118.0,
      defaultYield: 50,
      portionLabel: "porção 200 ml",
      usedIn: "Todos os itens do cardápio (opção de creme)"
    },
    {
      id: "creme-floresta-negra",
      category: "cremes",
      name: "Creme Floresta Negra",
      packLabel: "Caixa / Balde 10 L",
      defaultPrice: 124.0,
      defaultYield: 50,
      portionLabel: "porção 200 ml",
      usedIn: "Todos os itens do cardápio (opção de creme)"
    },
    {
      id: "creme-chiclete-banana",
      category: "cremes",
      name: "Creme Chiclete com Banana",
      packLabel: "Caixa / Balde 10 L",
      defaultPrice: 115.0,
      defaultYield: 50,
      portionLabel: "porção 200 ml",
      usedIn: "Todos os itens do cardápio (opção de creme)"
    },
    {
      id: "base-leite-shake",
      category: "cremes",
      name: "Leite Integral / Base p/ Milk Shake",
      packLabel: "Caixa c/ 12 L",
      defaultPrice: 62.0,
      defaultYield: 60,
      portionLabel: "porção 200 ml",
      usedIn: "Milk Shake na Garrafa 400 ml e 500 ml"
    },

    // 2. Acompanhamentos Tradicionais (9 itens)
    {
      id: "acomp-leite-po",
      category: "acomp_trad",
      name: "Leite em Pó",
      packLabel: "Pacote 1 kg",
      defaultPrice: 36.0,
      defaultYield: 50,
      portionLabel: "porção 20 g",
      usedIn: "Tradicional, Gourmet, Açaí na Garrafa e Leitinho Gold"
    },
    {
      id: "acomp-farinha-lactea",
      category: "acomp_trad",
      name: "Farinha Láctea",
      packLabel: "Pacote 1 kg",
      defaultPrice: 26.0,
      defaultYield: 50,
      portionLabel: "porção 20 g",
      usedIn: "Açaí Tradicional e Gourmet (200/300/500 ml)"
    },
    {
      id: "acomp-mms",
      category: "acomp_trad",
      name: "M&Ms / Confeitos de Chocolate",
      packLabel: "Pacote 1 kg",
      defaultPrice: 64.0,
      defaultYield: 50,
      portionLabel: "porção 20 g",
      usedIn: "Açaí Tradicional e Gourmet (200/300/500 ml)"
    },
    {
      id: "acomp-jujuba",
      category: "acomp_trad",
      name: "Jujuba",
      packLabel: "Pacote 1 kg",
      defaultPrice: 18.0,
      defaultYield: 50,
      portionLabel: "porção 20 g",
      usedIn: "Açaí Tradicional e Gourmet (200/300/500 ml)"
    },
    {
      id: "acomp-sucrilho",
      category: "acomp_trad",
      name: "Sucrilho / Cereal",
      packLabel: "Pacote 1 kg",
      defaultPrice: 24.0,
      defaultYield: 50,
      portionLabel: "porção 20 g",
      usedIn: "Açaí Tradicional e Gourmet (200/300/500 ml)"
    },
    {
      id: "acomp-granola",
      category: "acomp_trad",
      name: "Granola Crocante",
      packLabel: "Pacote 1 kg",
      defaultPrice: 22.0,
      defaultYield: 40,
      portionLabel: "porção 25 g",
      usedIn: "Açaí Tradicional e Gourmet (200/300/500 ml)"
    },
    {
      id: "acomp-pacoca",
      category: "acomp_trad",
      name: "Paçoca",
      packLabel: "Pote c/ 50 un",
      defaultPrice: 22.0,
      defaultYield: 50,
      portionLabel: "1 unidade",
      usedIn: "Açaí Tradicional e Gourmet (200/300/500 ml)"
    },
    {
      id: "acomp-chocoball",
      category: "acomp_trad",
      name: "Chocoball",
      packLabel: "Pacote 1 kg",
      defaultPrice: 28.0,
      defaultYield: 50,
      portionLabel: "porção 20 g",
      usedIn: "Açaí Tradicional e Gourmet (200/300/500 ml)"
    },
    {
      id: "acomp-amendoim",
      category: "acomp_trad",
      name: "Amendoim Triturado",
      packLabel: "Pacote 1 kg",
      defaultPrice: 22.0,
      defaultYield: 50,
      portionLabel: "porção 20 g",
      usedIn: "Açaí Tradicional, Gourmet e Copo Ferrero Rocher"
    },

    // 3. Acompanhamentos Gourmet (4 itens)
    {
      id: "gour-bis",
      category: "acomp_gour",
      name: "Bis",
      packLabel: "4 Caixas (80 un)",
      defaultPrice: 26.0,
      defaultYield: 40,
      portionLabel: "2 unidades",
      usedIn: "Açaí Gourmet (200/300/500 ml)"
    },
    {
      id: "gour-gotas-choc",
      category: "acomp_gour",
      name: "Gotas de Chocolate",
      packLabel: "Pacote 1 kg",
      defaultPrice: 38.0,
      defaultYield: 45,
      portionLabel: "porção 22 g",
      usedIn: "Açaí Gourmet (200/300/500 ml)"
    },
    {
      id: "gour-canudinho",
      category: "acomp_gour",
      name: "Canudinho Wafer",
      packLabel: "Balde c/ 100 un",
      defaultPrice: 28.0,
      defaultYield: 50,
      portionLabel: "2 unidades",
      usedIn: "Açaí Gourmet (200/300/500 ml)"
    },
    {
      id: "gour-ovomaltine",
      category: "acomp_gour",
      name: "Ovomaltine",
      packLabel: "Pacote 1 kg",
      defaultPrice: 48.0,
      defaultYield: 50,
      portionLabel: "porção 20 g",
      usedIn: "Açaí Gourmet (200/300/500 ml)"
    },

    // 4. Recheios Gourmet & Especiais da Linha Premium (6 itens)
    {
      id: "rech-pistache",
      category: "recheios_prem",
      name: "Creme / Recheio de Pistache",
      packLabel: "Balde 1 kg",
      defaultPrice: 95.0,
      defaultYield: 25,
      portionLabel: "porção 40 g",
      usedIn: "Açaí Gourmet e Copo Tentação de Pistache 400 ml"
    },
    {
      id: "rech-avela",
      category: "recheios_prem",
      name: "Chocolate de Avelã / Creme de Avelã",
      packLabel: "Balde 3 kg",
      defaultPrice: 96.0,
      defaultYield: 60,
      portionLabel: "porção 50 g",
      usedIn: "Açaí Gourmet, Ferrero Rocher e Supremo Maracujá"
    },
    {
      id: "prem-mousse-maracuja",
      category: "recheios_prem",
      name: "Mousse de Maracujá (Recheio Trufado)",
      packLabel: "Balde / Receita 2 kg",
      defaultPrice: 58.0,
      defaultYield: 35,
      portionLabel: "porção 55 g",
      usedIn: "Copo Trufado Supremo Maracujá 400 ml"
    },
    {
      id: "prem-creme-leitinho",
      category: "recheios_prem",
      name: "Creme de Leitinho (Recheio Trufado)",
      packLabel: "Balde / Receita 2 kg",
      defaultPrice: 64.0,
      defaultYield: 35,
      portionLabel: "porção 55 g",
      usedIn: "Copo Trufado Leitinho Gold 400 ml"
    },
    {
      id: "prem-delicia-abacaxi",
      category: "recheios_prem",
      name: "Doce Delícia de Abacaxi (Recheio)",
      packLabel: "Balde / Receita 2 kg",
      defaultPrice: 54.0,
      defaultYield: 35,
      portionLabel: "porção 55 g",
      usedIn: "Copo Trufado Delícia de Abacaxi 400 ml"
    },
    {
      id: "prem-bombom-ferrero",
      category: "recheios_prem",
      name: "Bombom Ferrero / Finalização Avelã",
      packLabel: "Caixa c/ 24 un",
      defaultPrice: 56.0,
      defaultYield: 24,
      portionLabel: "1 unidade",
      usedIn: "Copo Trufado Ferrero Rocher 400 ml"
    },

    // 5. Frutas Frescas (2 itens)
    {
      id: "fruta-banana",
      category: "frutas",
      name: "Banana Prata / Nanica",
      packLabel: "Dúzia (~1,5 kg)",
      defaultPrice: 10.0,
      defaultYield: 15,
      portionLabel: "porção fatiada",
      usedIn: "Açaí Gourmet (200/300/500 ml)"
    },
    {
      id: "fruta-uva",
      category: "frutas",
      name: "Uva Sem Semente",
      packLabel: "Bandeja 500 g",
      defaultPrice: 12.0,
      defaultYield: 12,
      portionLabel: "porção 40 g",
      usedIn: "Açaí Gourmet (200/300/500 ml)"
    },

    // 6. Coberturas & Caldas (3 itens)
    {
      id: "cob-morango",
      category: "coberturas",
      name: "Cobertura de Morango",
      packLabel: "Frasco 1,3 kg",
      defaultPrice: 22.0,
      defaultYield: 50,
      portionLabel: "porção 25 g",
      usedIn: "Tradicional, Gourmet e Milk Shake na Garrafa"
    },
    {
      id: "cob-chocolate",
      category: "coberturas",
      name: "Cobertura de Chocolate",
      packLabel: "Frasco 1,3 kg",
      defaultPrice: 24.0,
      defaultYield: 50,
      portionLabel: "porção 25 g",
      usedIn: "Tradicional, Gourmet e Milk Shake na Garrafa"
    },
    {
      id: "cob-leite-condensado",
      category: "coberturas",
      name: "Leite Condensado",
      packLabel: "Caixa 395 g",
      defaultPrice: 6.5,
      defaultYield: 10,
      portionLabel: "porção 40 g",
      usedIn: "Tradicional, Gourmet, Açaí na Garrafa e Milk Shake"
    },

    // 7. Embalagens & Descartáveis (7 itens)
    {
      id: "emb-isopor-200",
      category: "embalagens",
      name: "Pote de Isopor 200 ml c/ Tampa",
      packLabel: "Fardo c/ 100 un",
      defaultPrice: 34.0,
      defaultYield: 100,
      portionLabel: "1 pote + tampa",
      usedIn: "Açaí Tradicional 200 ml e Gourmet 200 ml"
    },
    {
      id: "emb-isopor-300",
      category: "embalagens",
      name: "Pote de Isopor 300 ml c/ Tampa",
      packLabel: "Fardo c/ 100 un",
      defaultPrice: 42.0,
      defaultYield: 100,
      portionLabel: "1 pote + tampa",
      usedIn: "Açaí Tradicional 300 ml e Gourmet 300 ml"
    },
    {
      id: "emb-isopor-500",
      category: "embalagens",
      name: "Pote de Isopor 500 ml c/ Tampa",
      packLabel: "Fardo c/ 100 un",
      defaultPrice: 54.0,
      defaultYield: 100,
      portionLabel: "1 pote + tampa",
      usedIn: "Açaí Tradicional 500 ml e Gourmet 500 ml"
    },
    {
      id: "emb-garrafa-400",
      category: "embalagens",
      name: "Garrafa Plástica 400 ml c/ Tampa + Rótulo",
      packLabel: "Fardo c/ 100 un",
      defaultPrice: 95.0,
      defaultYield: 100,
      portionLabel: "1 garrafa",
      usedIn: "Açaí na Garrafa 400 ml e Milk Shake na Garrafa 400 ml"
    },
    {
      id: "emb-garrafa-500",
      category: "embalagens",
      name: "Garrafa Plástica 500 ml c/ Tampa + Rótulo",
      packLabel: "Fardo c/ 100 un",
      defaultPrice: 110.0,
      defaultYield: 100,
      portionLabel: "1 garrafa",
      usedIn: "Açaí na Garrafa 500 ml e Milk Shake na Garrafa 500 ml"
    },
    {
      id: "emb-copo-premium-400",
      category: "embalagens",
      name: "Copo Transparente 400 ml c/ Tampa (Premium)",
      packLabel: "Fardo c/ 50 un",
      defaultPrice: 48.0,
      defaultYield: 50,
      portionLabel: "1 copo + tampa",
      usedIn: "Todos os 5 Copos Trufados da Linha Premium 400 ml"
    },
    {
      id: "emb-kit-descartaveis",
      category: "embalagens",
      name: "Colheres, Canudos, Guardanapos e Sacolas",
      packLabel: "Kit p/ 100 pedidos",
      defaultPrice: 28.0,
      defaultYield: 100,
      portionLabel: "1 kit expedição",
      usedIn: "Todos os 15 itens do cardápio (Retirada e Delivery)"
    }
  ];

  // Helpers para calcular custo unitário de um insumo ou média de uma categoria
  function getSupplyEffective(supply, customCosts) {
    const custom = (customCosts && customCosts[supply.id]) || {};
    const price = custom.price !== undefined && custom.price !== null && custom.price !== "" ? Number(custom.price) : supply.defaultPrice;
    const yieldQty = Math.max(1, Number(custom.yieldQty || supply.defaultYield || 1));
    const packLabel = custom.packLabel || supply.packLabel;
    return {
      ...supply,
      price: isFinite(price) && price >= 0 ? price : supply.defaultPrice,
      yieldQty,
      packLabel,
      unitCost: (isFinite(price) && price >= 0 ? price : supply.defaultPrice) / yieldQty,
      isCustom: custom.price !== undefined || custom.yieldQty !== undefined
    };
  }

  function getResolvedSupplies(customCosts) {
    return DEFAULT_SUPPLIES.map((s) => getSupplyEffective(s, customCosts));
  }

  function avgCategoryUnitCost(resolvedMap, categoryId, excludeIds) {
    const excluded = new Set(excludeIds || []);
    const list = Object.values(resolvedMap).filter(
      (s) => s.category === categoryId && !excluded.has(s.id)
    );
    if (!list.length) return 0;
    return list.reduce((acc, s) => acc + s.unitCost, 0) / list.length;
  }

  // Fichas técnicas completas de TODOS os 15 produtos presentes no cardápio
  // Cada receita soma os insumos exatos + média das escolhas livres do cliente
  const MENU_RECIPES = [
    {
      productId: "trad-200",
      name: "Açaí Tradicional 200 ml",
      categoryLabel: "Açaí Tradicional",
      salePrice: 8.0,
      compositionText: "Isopor 200 ml + Creme (200 ml) + 2 Acomp. Trad. + 1 Cobertura + Kit",
      calcCost: (m) =>
        m["emb-isopor-200"].unitCost +
        1.0 * avgCategoryUnitCost(m, "cremes", ["base-leite-shake"]) +
        2 * avgCategoryUnitCost(m, "acomp_trad") +
        1 * avgCategoryUnitCost(m, "coberturas") +
        m["emb-kit-descartaveis"].unitCost
    },
    {
      productId: "trad-300",
      name: "Açaí Tradicional 300 ml",
      categoryLabel: "Açaí Tradicional",
      salePrice: 13.0,
      compositionText: "Isopor 300 ml + Creme (300 ml) + 3 Acomp. Trad. + 1 Cobertura + Kit",
      calcCost: (m) =>
        m["emb-isopor-300"].unitCost +
        1.5 * avgCategoryUnitCost(m, "cremes", ["base-leite-shake"]) +
        3 * avgCategoryUnitCost(m, "acomp_trad") +
        1 * avgCategoryUnitCost(m, "coberturas") +
        m["emb-kit-descartaveis"].unitCost
    },
    {
      productId: "trad-500",
      name: "Açaí Tradicional 500 ml",
      categoryLabel: "Açaí Tradicional",
      salePrice: 17.0,
      compositionText: "Isopor 500 ml + Creme (500 ml) + 5 Acomp. Trad. + 1 Cobertura + Kit",
      calcCost: (m) =>
        m["emb-isopor-500"].unitCost +
        2.3 * avgCategoryUnitCost(m, "cremes", ["base-leite-shake"]) +
        5 * avgCategoryUnitCost(m, "acomp_trad") +
        1 * avgCategoryUnitCost(m, "coberturas") +
        m["emb-kit-descartaveis"].unitCost
    },
    {
      productId: "gour-200",
      name: "Açaí Gourmet 200 ml",
      categoryLabel: "Açaí Gourmet",
      salePrice: 10.0,
      compositionText: "Isopor 200 ml + Creme + 2 Acomp. + 1 Recheio Nobre + 1 Fruta + 1 Cob. + Kit",
      calcCost: (m) =>
        m["emb-isopor-200"].unitCost +
        0.95 * avgCategoryUnitCost(m, "cremes", ["base-leite-shake"]) +
        1 * avgCategoryUnitCost(m, "acomp_trad") +
        1 * avgCategoryUnitCost(m, "acomp_gour") +
        0.5 * (m["rech-pistache"].unitCost + m["rech-avela"].unitCost) * 0.75 +
        1 * avgCategoryUnitCost(m, "frutas") +
        1 * avgCategoryUnitCost(m, "coberturas") +
        m["emb-kit-descartaveis"].unitCost
    },
    {
      productId: "gour-300",
      name: "Açaí Gourmet 300 ml",
      categoryLabel: "Açaí Gourmet",
      salePrice: 15.0,
      compositionText: "Isopor 300 ml + Creme + 3 Acomp. + 1 Recheio Nobre + 1 Fruta + 1 Cob. + Kit",
      calcCost: (m) =>
        m["emb-isopor-300"].unitCost +
        1.4 * avgCategoryUnitCost(m, "cremes", ["base-leite-shake"]) +
        1.5 * avgCategoryUnitCost(m, "acomp_trad") +
        1.5 * avgCategoryUnitCost(m, "acomp_gour") +
        0.5 * (m["rech-pistache"].unitCost + m["rech-avela"].unitCost) +
        1 * avgCategoryUnitCost(m, "frutas") +
        1 * avgCategoryUnitCost(m, "coberturas") +
        m["emb-kit-descartaveis"].unitCost
    },
    {
      productId: "gour-500",
      name: "Açaí Gourmet 500 ml",
      categoryLabel: "Açaí Gourmet",
      salePrice: 20.0,
      compositionText: "Isopor 500 ml + Creme (3 sab.) + 4 Acomp. + 1 Recheio Nobre + 1 Fruta + 1 Cob. + Kit",
      calcCost: (m) =>
        m["emb-isopor-500"].unitCost +
        2.15 * avgCategoryUnitCost(m, "cremes", ["base-leite-shake"]) +
        2 * avgCategoryUnitCost(m, "acomp_trad") +
        2 * avgCategoryUnitCost(m, "acomp_gour") +
        0.5 * (m["rech-pistache"].unitCost + m["rech-avela"].unitCost) * 1.15 +
        1 * avgCategoryUnitCost(m, "frutas") +
        1 * avgCategoryUnitCost(m, "coberturas") +
        m["emb-kit-descartaveis"].unitCost
    },
    {
      productId: "garrafa-400",
      name: "Açaí na Garrafa 400 ml",
      categoryLabel: "Garrafas & Milk Shake",
      salePrice: 13.0,
      compositionText: "Garrafa 400 ml + Cremes (até 2 sab.) + Leite em Pó + Leite Condensado + Kit",
      calcCost: (m) =>
        m["emb-garrafa-400"].unitCost +
        1.75 * avgCategoryUnitCost(m, "cremes", ["base-leite-shake"]) +
        1.2 * m["acomp-leite-po"].unitCost +
        1.2 * m["cob-leite-condensado"].unitCost +
        m["emb-kit-descartaveis"].unitCost
    },
    {
      productId: "garrafa-500",
      name: "Açaí na Garrafa 500 ml",
      categoryLabel: "Garrafas & Milk Shake",
      salePrice: 16.0,
      compositionText: "Garrafa 500 ml + Cremes (até 2 sab.) + Leite em Pó + Leite Condensado + Kit",
      calcCost: (m) =>
        m["emb-garrafa-500"].unitCost +
        2.2 * avgCategoryUnitCost(m, "cremes", ["base-leite-shake"]) +
        1.5 * m["acomp-leite-po"].unitCost +
        1.5 * m["cob-leite-condensado"].unitCost +
        m["emb-kit-descartaveis"].unitCost
    },
    {
      productId: "milkshake-400",
      name: "Milk Shake na Garrafa 400 ml",
      categoryLabel: "Garrafas & Milk Shake",
      salePrice: 13.0,
      compositionText: "Garrafa 400 ml + Creme (até 2 sab.) + Base Leite Integral + 1 Cobertura + Kit",
      calcCost: (m) =>
        m["emb-garrafa-400"].unitCost +
        1.1 * avgCategoryUnitCost(m, "cremes", ["base-leite-shake"]) +
        1.0 * m["base-leite-shake"].unitCost +
        1.2 * avgCategoryUnitCost(m, "coberturas") +
        m["emb-kit-descartaveis"].unitCost
    },
    {
      productId: "milkshake-500",
      name: "Milk Shake na Garrafa 500 ml",
      categoryLabel: "Garrafas & Milk Shake",
      salePrice: 16.0,
      compositionText: "Garrafa 500 ml + Creme (até 2 sab.) + Base Leite Integral + 1 Cobertura + Kit",
      calcCost: (m) =>
        m["emb-garrafa-500"].unitCost +
        1.4 * avgCategoryUnitCost(m, "cremes", ["base-leite-shake"]) +
        1.25 * m["base-leite-shake"].unitCost +
        1.4 * avgCategoryUnitCost(m, "coberturas") +
        m["emb-kit-descartaveis"].unitCost
    },
    {
      productId: "premium-ferrero",
      name: "Ferrero Rocher (Copo Trufado 400 ml)",
      categoryLabel: "Linha Premium",
      salePrice: 22.0,
      compositionText: "Copo 400 ml + Creme Base + Creme de Avelã (truf.+rech.) + Amendoim + Bombom Ferrero + Kit",
      calcCost: (m) =>
        m["emb-copo-premium-400"].unitCost +
        1.25 * avgCategoryUnitCost(m, "cremes", ["base-leite-shake"]) +
        2.5 * m["rech-avela"].unitCost +
        1.5 * m["acomp-amendoim"].unitCost +
        1 * m["prem-bombom-ferrero"].unitCost +
        m["emb-kit-descartaveis"].unitCost
    },
    {
      productId: "premium-maracuja",
      name: "Supremo Maracujá (Copo Trufado 400 ml)",
      categoryLabel: "Linha Premium",
      salePrice: 22.0,
      compositionText: "Copo 400 ml + Creme Base + Mousse Maracujá (truf.+2 rech.) + Creme de Avelã + Kit",
      calcCost: (m) =>
        m["emb-copo-premium-400"].unitCost +
        1.25 * avgCategoryUnitCost(m, "cremes", ["base-leite-shake"]) +
        2.6 * m["prem-mousse-maracuja"].unitCost +
        1.0 * m["rech-avela"].unitCost +
        m["emb-kit-descartaveis"].unitCost
    },
    {
      productId: "premium-leitinho",
      name: "Leitinho Gold (Copo Trufado 400 ml)",
      categoryLabel: "Linha Premium",
      salePrice: 22.0,
      compositionText: "Copo 400 ml + Creme Base + Creme de Leitinho (truf.+2 rech.) + Leite em Pó + Kit",
      calcCost: (m) =>
        m["emb-copo-premium-400"].unitCost +
        1.25 * avgCategoryUnitCost(m, "cremes", ["base-leite-shake"]) +
        2.6 * m["prem-creme-leitinho"].unitCost +
        2.0 * m["acomp-leite-po"].unitCost +
        m["emb-kit-descartaveis"].unitCost
    },
    {
      productId: "premium-abacaxi",
      name: "Delícia de Abacaxi (Copo Trufado 400 ml)",
      categoryLabel: "Linha Premium",
      salePrice: 22.0,
      compositionText: "Copo 400 ml + Creme Base + Doce Delícia de Abacaxi (truf.+2 rech.+cob.) + Kit",
      calcCost: (m) =>
        m["emb-copo-premium-400"].unitCost +
        1.25 * avgCategoryUnitCost(m, "cremes", ["base-leite-shake"]) +
        2.8 * m["prem-delicia-abacaxi"].unitCost +
        m["emb-kit-descartaveis"].unitCost
    },
    {
      productId: "premium-pistache",
      name: "Tentação de Pistache (Copo Trufado 400 ml)",
      categoryLabel: "Linha Premium",
      salePrice: 25.0,
      compositionText: "Copo 400 ml + Creme Base + Creme de Pistache (truf.+2 rech.+finalização) + Kit",
      calcCost: (m) =>
        m["emb-copo-premium-400"].unitCost +
        1.25 * avgCategoryUnitCost(m, "cremes", ["base-leite-shake"]) +
        2.5 * m["rech-pistache"].unitCost +
        m["emb-kit-descartaveis"].unitCost
    }
  ];

  function computeMenuCosts(customCosts) {
    const resolved = getResolvedSupplies(customCosts);
    const map = {};
    resolved.forEach((s) => {
      map[s.id] = s;
    });

    return MENU_RECIPES.map((r) => {
      const cmv = Number(r.calcCost(map).toFixed(2));
      const profit = Number((r.salePrice - cmv).toFixed(2));
      const marginPct = r.salePrice > 0 ? (profit / r.salePrice) * 100 : 0;
      return {
        ...r,
        cmv,
        profit,
        marginPct
      };
    });
  }

  function estimateOrderItemCmv(orderItem, menuCostMap) {
    if (!orderItem) return 0;
    const qty = Math.max(1, Number(orderItem.qty || 1));
    const unitPrice = Number(orderItem.unitPrice || 0);
    const pid = String(orderItem.productId || "");
    const nameLower = String(orderItem.name || "").toLowerCase();

    let recipe = menuCostMap[pid];
    if (!recipe) {
      if (nameLower.includes("ferrero")) recipe = menuCostMap["premium-ferrero"];
      else if (nameLower.includes("maracuj")) recipe = menuCostMap["premium-maracuja"];
      else if (nameLower.includes("leitinho")) recipe = menuCostMap["premium-leitinho"];
      else if (nameLower.includes("abacaxi")) recipe = menuCostMap["premium-abacaxi"];
      else if (nameLower.includes("pistache")) recipe = menuCostMap["premium-pistache"];
      else if (nameLower.includes("milk") && nameLower.includes("500")) recipe = menuCostMap["milkshake-500"];
      else if (nameLower.includes("milk")) recipe = menuCostMap["milkshake-400"];
      else if (nameLower.includes("garrafa") && nameLower.includes("500")) recipe = menuCostMap["garrafa-500"];
      else if (nameLower.includes("garrafa")) recipe = menuCostMap["garrafa-400"];
      else if (nameLower.includes("gourmet") && nameLower.includes("500")) recipe = menuCostMap["gour-500"];
      else if (nameLower.includes("gourmet") && nameLower.includes("300")) recipe = menuCostMap["gour-300"];
      else if (nameLower.includes("gourmet")) recipe = menuCostMap["gour-200"];
      else if (nameLower.includes("500")) recipe = menuCostMap["trad-500"];
      else if (nameLower.includes("300")) recipe = menuCostMap["trad-300"];
      else if (nameLower.includes("200")) recipe = menuCostMap["trad-200"];
    }

    if (!recipe) {
      return Number((unitPrice * 0.45 * qty).toFixed(2));
    }

    // Se o cliente adicionou extras (+R$ 2,00 cada), estima ~40% de custo dos ingredientes extras
    const extrasDelta = Math.max(0, unitPrice - recipe.salePrice);
    const unitCmv = recipe.cmv + extrasDelta * 0.4;
    return Number((unitCmv * qty).toFixed(2));
  }

  return {
    SUPPLY_CATEGORIES,
    DEFAULT_SUPPLIES,
    MENU_RECIPES,
    getSupplyEffective,
    getResolvedSupplies,
    computeMenuCosts,
    estimateOrderItemCmv
  };
})();

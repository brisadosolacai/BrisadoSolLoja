/**
 * Brisa do Sol Açaí — Catálogo Oficial Atualizado do Web App
 */
window.BRISA_DATA = (function () {
  const STORE = {
    name: "Brisa do Sol Açaí",
    slogan: "Sabor que vem da Praia",
    whatsapp: "5584994527534",
    whatsappDisplay: "(84) 99452-7534",
    instagramHandle: "@brisadosolacai",
    instagramUrl: "https://instagram.com/brisadosolacai",
    serviceModeNote: "Exclusivo para Retirada ou Delivery",
    extraPrice: 2.0
  };

  const CREAMS = [
    "Açaí",
    "Creme de Ninho",
    "Ninho Trufado",
    "Creme de Tapioca",
    "Cupuaçu",
    "Babaloo Morango",
    "Menta com chocolate",
    "Abacaxi Suíço",
    "Floresta Negra",
    "Chiclete com banana"
  ];

  const TOPPINGS_TRAD = [
    "Leite em Pó",
    "Farinha Láctea",
    "M&Ms",
    "Jujuba",
    "Sucrilho / Cereal",
    "Granola",
    "Paçoca",
    "Chocoball",
    "Amendoim"
  ];

  const TOPPINGS_GOURMET = [
    "Bis",
    "Gotas de Chocolate",
    "Canudinho",
    "Ovomaltine"
  ];

  const FILLINGS = ["Pistache", "Chocolate de avelã"];
  const FRUITS = ["Banana", "Uva"];
  const SYRUPS = ["Morango", "Chocolate", "Leite Condensado"];

  const BUILDER_SIZES = {
    trad: [
      {
        id: "trad-200",
        line: "trad",
        lineLabel: "Açaí Tradicional",
        size: "200 ml",
        sizeKey: "200",
        price: 8.0,
        summary: "Pote de isopor • 2 cremes • 2 acomp. • 1 cobertura",
        limits: { cremes: 2, acomp: 2, recheio: 0, frutas: 0, cobertura: 1 },
        image: "assets/images/isopor-trad-200.jpg",
        tileBg: "#F7F2F7"
      },
      {
        id: "trad-300",
        line: "trad",
        lineLabel: "Açaí Tradicional",
        size: "300 ml",
        sizeKey: "300",
        price: 13.0,
        summary: "Pote de isopor • 2 cremes • 3 acomp. • 1 cobertura",
        limits: { cremes: 2, acomp: 3, recheio: 0, frutas: 0, cobertura: 1 },
        image: "assets/images/isopor-trad-300.jpg",
        tileBg: "#F7F2F7"
      },
      {
        id: "trad-500",
        line: "trad",
        lineLabel: "Açaí Tradicional",
        size: "500 ml",
        sizeKey: "500",
        price: 17.0,
        summary: "Pote de isopor • 2 cremes • 5 acomp. • 1 cobertura",
        limits: { cremes: 2, acomp: 5, recheio: 0, frutas: 0, cobertura: 1 },
        image: "assets/images/isopor-trad-500.jpg",
        tileBg: "#F7F2F7"
      }
    ],
    gour: [
      {
        id: "gour-200",
        line: "gour",
        lineLabel: "Açaí Gourmet",
        size: "200 ml",
        sizeKey: "200",
        price: 10.0,
        summary: "Isopor • 2 cremes • 2 acomp. • 1 recheio • 1 cobertura + 1 fruta",
        limits: { cremes: 2, acomp: 2, recheio: 1, frutas: 1, cobertura: 1 },
        image: "assets/images/acai-gourmet.jpg",
        tileBg: "#FFFAF4"
      },
      {
        id: "gour-300",
        line: "gour",
        lineLabel: "Açaí Gourmet",
        size: "300 ml",
        sizeKey: "300",
        price: 15.0,
        summary: "Isopor • 2 cremes • 3 acomp. • 1 recheio • 1 cobertura + 1 fruta",
        limits: { cremes: 2, acomp: 3, recheio: 1, frutas: 1, cobertura: 1 },
        image: "assets/images/acai-gourmet.jpg",
        tileBg: "#FFFAF4"
      },
      {
        id: "gour-500",
        line: "gour",
        lineLabel: "Açaí Gourmet",
        size: "500 ml",
        sizeKey: "500",
        price: 20.0,
        summary: "Isopor • 3 cremes • 4 acomp. • 1 recheio • 1 cobertura + 1 fruta",
        limits: { cremes: 3, acomp: 4, recheio: 1, frutas: 1, cobertura: 1 },
        image: "assets/images/acai-gourmet.jpg",
        tileBg: "#FFFAF4"
      }
    ],
    garrafa: [
      {
        id: "garrafa-400",
        line: "garrafa",
        lineLabel: "Açaí na Garrafa",
        size: "400 ml",
        sizeKey: "400",
        price: 13.0,
        summary: "Até 2 cremes à escolha + leite em pó + leite condensado",
        limits: { cremes: 2, acomp: 0, recheio: 0, frutas: 0, cobertura: 0 },
        image: "assets/images/acai-garrafa.jpg",
        tileBg: "#F7F2F7"
      },
      {
        id: "garrafa-500",
        line: "garrafa",
        lineLabel: "Açaí na Garrafa",
        size: "500 ml",
        sizeKey: "500",
        price: 16.0,
        summary: "Até 2 cremes à escolha + leite em pó + leite condensado",
        limits: { cremes: 2, acomp: 0, recheio: 0, frutas: 0, cobertura: 0 },
        image: "assets/images/acai-garrafa.jpg",
        tileBg: "#F7F2F7"
      }
    ],
    milkshake: [
      {
        id: "milkshake-400",
        line: "milkshake",
        lineLabel: "Milk Shake na Garrafa",
        size: "400 ml",
        sizeKey: "400",
        price: 13.0,
        summary: "Na garrafa • Até 2 sabores de creme + 1 cobertura",
        limits: { cremes: 2, acomp: 0, recheio: 0, frutas: 0, cobertura: 1 },
        image: "assets/images/milkshake.jpg",
        tileBg: "#FFEEEE"
      },
      {
        id: "milkshake-500",
        line: "milkshake",
        lineLabel: "Milk Shake na Garrafa",
        size: "500 ml",
        sizeKey: "500",
        price: 16.0,
        summary: "Na garrafa • Até 2 sabores de creme + 1 cobertura",
        limits: { cremes: 2, acomp: 0, recheio: 0, frutas: 0, cobertura: 1 },
        image: "assets/images/milkshake.jpg",
        tileBg: "#FFEEEE"
      }
    ]
  };

  const PREMIUM_CUPS = [
    {
      id: "premium-ferrero",
      slug: "ferrero-rocher",
      name: "Ferrero Rocher",
      subtitle: "Linha Premium • Copo Trufado 400 ml",
      category: "premium",
      categoryLabel: "Linha Premium",
      size: "400 ml",
      price: 22.0,
      rating: "5.0",
      badge: "Mais Pedido",
      shortDesc: "Trufado com creme de avelã e amendoim, recheio de avelã e até 2 cremes à sua escolha.",
      fullDesc: "Trufado com creme de avelã e amendoim, recheio de avelã e finalizado com creme de avelã e amendoim. Escolha até 2 sabores de creme à sua vontade!",
      layers: [
        "Até 2 sabores de creme à sua escolha (padrão: Açaí)",
        "Trufado com creme de avelã e amendoim",
        "Recheio cremoso de avelã",
        "Finalizado com creme de avelã e amendoim"
      ],
      image: "assets/images/premium-ferrero.jpg",
      tileBg: "#FFFAF4"
    },
    {
      id: "premium-maracuja",
      slug: "supremo-maracuja",
      name: "Supremo Maracujá",
      subtitle: "Linha Premium • Copo Trufado 400 ml",
      category: "premium",
      categoryLabel: "Linha Premium",
      size: "400 ml",
      price: 22.0,
      rating: "4.9",
      badge: "Tropical",
      shortDesc: "Trufado com mousse de maracujá, 2 recheios, creme de avelã e até 2 cremes à escolha.",
      fullDesc: "Trufado com mousse de maracujá + 2 recheios de mousse de maracujá + finalizado com mousse de maracujá e creme de avelã. Escolha até 2 sabores de creme à sua vontade!",
      layers: [
        "Até 2 sabores de creme à sua escolha (padrão: Açaí)",
        "Trufado com mousse de maracujá",
        "2 recheios generosos de mousse de maracujá",
        "Finalizado com mousse de maracujá e creme de avelã"
      ],
      image: "assets/images/premium-maracuja.jpg",
      tileBg: "#FFF8EC"
    },
    {
      id: "premium-leitinho",
      slug: "leitinho-gold",
      name: "Leitinho Gold",
      subtitle: "Linha Premium • Copo Trufado 400 ml",
      category: "premium",
      categoryLabel: "Linha Premium",
      size: "400 ml",
      price: 22.0,
      rating: "5.0",
      badge: "Sucesso",
      shortDesc: "Trufado com creme de leitinho, 2 recheios, leite em pó e até 2 cremes à escolha.",
      fullDesc: "Trufado com creme de leitinho + 2 recheios de leitinho + 1 leite em pó, finalizado com creme de leitinho + leite em pó. Escolha até 2 sabores de creme à sua vontade!",
      layers: [
        "Até 2 sabores de creme à sua escolha (padrão: Açaí)",
        "Trufado com creme de leitinho",
        "2 recheios de leitinho + 1 camada de leite em pó",
        "Finalizado com creme de leitinho + leite em pó"
      ],
      image: "assets/images/premium-leitinho.jpg",
      tileBg: "#F7F2F7"
    },
    {
      id: "premium-abacaxi",
      slug: "delicia-de-abacaxi",
      name: "Delícia de Abacaxi",
      subtitle: "Linha Premium • Copo Trufado 400 ml",
      category: "premium",
      categoryLabel: "Linha Premium",
      size: "400 ml",
      price: 22.0,
      rating: "4.9",
      badge: "Refrescante",
      shortDesc: "Trufado com delícia de abacaxi, 2 recheios cremosos e até 2 cremes à escolha.",
      fullDesc: "Trufado com delícia de abacaxi + 2 recheios de delícia de abacaxi + finalizado com delícia de abacaxi. Escolha até 2 sabores de creme à sua vontade!",
      layers: [
        "Até 2 sabores de creme à sua escolha (padrão: Açaí)",
        "Trufado com delícia de abacaxi",
        "2 recheios de delícia de abacaxi",
        "Finalizado com delícia de abacaxi"
      ],
      image: "assets/images/premium-abacaxi.jpg",
      tileBg: "#FFF4EC"
    },
    {
      id: "premium-pistache",
      slug: "tentacao-de-pistache",
      name: "Tentação de Pistache",
      subtitle: "Linha Premium • Copo Trufado 400 ml",
      category: "premium",
      categoryLabel: "Linha Premium",
      size: "400 ml",
      price: 25.0,
      rating: "5.0",
      badge: "Exclusivo",
      shortDesc: "Trufado com creme de pistache nobre, 2 recheios e até 2 cremes à escolha.",
      fullDesc: "Trufado com creme de pistache + 2 recheios de creme de pistache + finalizado com creme de pistache. Escolha até 2 sabores de creme à sua vontade!",
      layers: [
        "Até 2 sabores de creme à sua escolha (padrão: Açaí)",
        "Trufado com creme de pistache",
        "2 recheios de creme de pistache",
        "Finalizado com creme de pistache"
      ],
      image: "assets/images/premium-pistache.jpg",
      tileBg: "#F6F9E1"
    }
  ];

  const CATALOG = [
    ...PREMIUM_CUPS.map((item) => ({
      ...item,
      actionType: "premium",
      route: `#premium/${item.slug}`
    })),
    {
      id: "trad-200",
      name: "Açaí Tradicional 200 ml",
      subtitle: "Pote de isopor • 200 ml",
      category: "tradicional",
      categoryLabel: "Açaí Tradicional",
      size: "200 ml",
      price: 8.0,
      rating: "4.9",
      badge: "Isopor 200ml",
      shortDesc: "Embalagem térmica de isopor • 2 cremes + 2 acompanhamentos + 1 cobertura.",
      image: "assets/images/isopor-trad-200.jpg",
      tileBg: "#F7F2F7",
      actionType: "builder",
      route: "#montar/trad/200"
    },
    {
      id: "trad-300",
      name: "Açaí Tradicional 300 ml",
      subtitle: "Pote de isopor • 300 ml",
      category: "tradicional",
      categoryLabel: "Açaí Tradicional",
      size: "300 ml",
      price: 13.0,
      rating: "5.0",
      badge: "Isopor 300ml",
      shortDesc: "Embalagem térmica de isopor • 2 cremes + 3 acompanhamentos + 1 cobertura.",
      image: "assets/images/isopor-trad-300.jpg",
      tileBg: "#F7F2F7",
      actionType: "builder",
      route: "#montar/trad/300"
    },
    {
      id: "trad-500",
      name: "Açaí Tradicional 500 ml",
      subtitle: "Pote de isopor • 500 ml",
      category: "tradicional",
      categoryLabel: "Açaí Tradicional",
      size: "500 ml",
      price: 17.0,
      rating: "5.0",
      badge: "Isopor 500ml",
      shortDesc: "Embalagem térmica de isopor • 2 cremes + 5 acompanhamentos + 1 cobertura.",
      image: "assets/images/isopor-trad-500.jpg",
      tileBg: "#F7F2F7",
      actionType: "builder",
      route: "#montar/trad/500"
    },
    {
      id: "gour-200",
      name: "Açaí Gourmet 200 ml",
      subtitle: "Isopor • Recheio + Fruta",
      category: "gourmet",
      categoryLabel: "Açaí Gourmet",
      size: "200 ml",
      price: 10.0,
      rating: "4.9",
      badge: "Gourmet 200ml",
      shortDesc: "2 cremes + 2 acompanhamentos + 1 recheio gourmet + 1 cobertura + 1 fruta.",
      image: "assets/images/acai-gourmet.jpg",
      tileBg: "#FFFAF4",
      actionType: "builder",
      route: "#montar/gour/200"
    },
    {
      id: "gour-300",
      name: "Açaí Gourmet 300 ml",
      subtitle: "Isopor • Recheio + Fruta",
      category: "gourmet",
      categoryLabel: "Açaí Gourmet",
      size: "300 ml",
      price: 15.0,
      rating: "5.0",
      badge: "Gourmet 300ml",
      shortDesc: "2 cremes + 3 acompanhamentos + 1 recheio gourmet + 1 cobertura + 1 fruta.",
      image: "assets/images/acai-gourmet.jpg",
      tileBg: "#FFFAF4",
      actionType: "builder",
      route: "#montar/gour/300"
    },
    {
      id: "gour-500",
      name: "Açaí Gourmet 500 ml",
      subtitle: "Isopor • Recheio + Fruta",
      category: "gourmet",
      categoryLabel: "Açaí Gourmet",
      size: "500 ml",
      price: 20.0,
      rating: "5.0",
      badge: "Gourmet 500ml",
      shortDesc: "3 cremes + 4 acompanhamentos + 1 recheio gourmet + 1 cobertura + 1 fruta.",
      image: "assets/images/acai-gourmet.jpg",
      tileBg: "#FFFAF4",
      actionType: "builder",
      route: "#montar/gour/500"
    },
    {
      id: "garrafa-400",
      name: "Açaí na Garrafa 400 ml",
      subtitle: "Escolha até 2 cremes • 400 ml",
      category: "especiais",
      categoryLabel: "Garrafas & Milk Shake",
      size: "400 ml",
      price: 13.0,
      rating: "4.9",
      badge: "Garrafa 400ml",
      shortDesc: "Até 2 sabores de creme à escolha + camadas de leite em pó e leite condensado.",
      image: "assets/images/acai-garrafa.jpg",
      tileBg: "#F7F2F7",
      actionType: "garrafa",
      route: "#montar/garrafa/400"
    },
    {
      id: "garrafa-500",
      name: "Açaí na Garrafa 500 ml",
      subtitle: "Escolha até 2 cremes • 500 ml",
      category: "especiais",
      categoryLabel: "Garrafas & Milk Shake",
      size: "500 ml",
      price: 16.0,
      rating: "5.0",
      badge: "Garrafa 500ml",
      shortDesc: "Garrafa grande 500 ml • Até 2 sabores de creme + leite em pó + leite condensado.",
      image: "assets/images/acai-garrafa.jpg",
      tileBg: "#F7F2F7",
      actionType: "garrafa",
      route: "#montar/garrafa/500"
    },
    {
      id: "milkshake-400",
      name: "Milk Shake na Garrafa 400 ml",
      subtitle: "Na garrafa • 400 ml",
      category: "especiais",
      categoryLabel: "Garrafas & Milk Shake",
      size: "400 ml",
      price: 13.0,
      rating: "4.9",
      badge: "Garrafa 400ml",
      shortDesc: "Servido na garrafa 400 ml! Escolha até 2 sabores de creme e sua cobertura.",
      image: "assets/images/milkshake.jpg",
      tileBg: "#FFEEEE",
      actionType: "milkshake",
      route: "#montar/milkshake/400"
    },
    {
      id: "milkshake-500",
      name: "Milk Shake na Garrafa 500 ml",
      subtitle: "Na garrafa • 500 ml",
      category: "especiais",
      categoryLabel: "Garrafas & Milk Shake",
      size: "500 ml",
      price: 16.0,
      rating: "5.0",
      badge: "Garrafa 500ml",
      shortDesc: "Servido na garrafa 500 ml! Escolha até 2 sabores de creme e sua cobertura.",
      image: "assets/images/milkshake.jpg",
      tileBg: "#FFEEEE",
      actionType: "milkshake",
      route: "#montar/milkshake/500"
    }
  ];

  const CATEGORIES = [
    {
      id: "premium",
      shortName: "Copos Trufados",
      tagline: "400 ml • Até 2 cremes à escolha",
      image: "assets/images/premium-ferrero.jpg",
      route: "#premium"
    },
    {
      id: "tradicional",
      shortName: "Açaí Tradicional",
      tagline: "Isopor 200 ml, 300 ml e 500 ml",
      image: "assets/images/isopor-trad-300.jpg",
      route: "#montar/trad/200"
    },
    {
      id: "gourmet",
      shortName: "Açaí Gourmet",
      tagline: "Isopor com recheio nobre e fruta",
      image: "assets/images/acai-gourmet.jpg",
      route: "#montar/gour/300"
    },
    {
      id: "especiais",
      shortName: "Garrafas & Shake",
      tagline: "Garrafas 400 ml e 500 ml",
      image: "assets/images/acai-garrafa.jpg",
      route: "#cardapio/especiais"
    }
  ];

  return {
    STORE,
    CREAMS,
    TOPPINGS_TRAD,
    TOPPINGS_GOURMET,
    FILLINGS,
    FRUITS,
    SYRUPS,
    BUILDER_SIZES,
    PREMIUM_CUPS,
    CATALOG,
    CATEGORIES
  };
})();

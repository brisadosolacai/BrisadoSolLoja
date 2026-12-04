/**
 * Brisa do Sol Açaí — Catálogo Oficial do Web App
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
    "Chocoball"
  ];

  const TOPPINGS_GOURMET = [
    "Bis",
    "Gotas de Chocolate",
    "Canudinho",
    "Ovomaltine"
  ];

  const FILLINGS = ["Pistache", "Chocolate ao leite"];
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
        summary: "2 cremes • 2 acompanhamentos • 1 cobertura",
        limits: { cremes: 2, acomp: 2, recheio: 0, frutas: 0, cobertura: 1 },
        image: "assets/images/hero-acai.jpg",
        tileBg: "#F7F2F7"
      },
      {
        id: "trad-300",
        line: "trad",
        lineLabel: "Açaí Tradicional",
        size: "300 ml",
        sizeKey: "300",
        price: 13.0,
        summary: "2 cremes • 3 acompanhamentos • 1 cobertura",
        limits: { cremes: 2, acomp: 3, recheio: 0, frutas: 0, cobertura: 1 },
        image: "assets/images/hero-acai.jpg",
        tileBg: "#F7F2F7"
      },
      {
        id: "trad-500",
        line: "trad",
        lineLabel: "Açaí Tradicional",
        size: "500 ml",
        sizeKey: "500",
        price: 17.0,
        summary: "2 cremes • 5 acompanhamentos • 1 cobertura",
        limits: { cremes: 2, acomp: 5, recheio: 0, frutas: 0, cobertura: 1 },
        image: "assets/images/hero-acai.jpg",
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
        summary: "2 cremes • 2 acomp. • 1 recheio • 1 cobertura + 1 fruta",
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
        summary: "2 cremes • 3 acomp. • 1 recheio • 1 cobertura + 1 fruta",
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
        summary: "3 cremes • 4 acomp. • 1 recheio • 1 cobertura + 1 fruta",
        limits: { cremes: 3, acomp: 4, recheio: 1, frutas: 1, cobertura: 1 },
        image: "assets/images/acai-gourmet.jpg",
        tileBg: "#FFFAF4"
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
      shortDesc: "Trufado com creme de avelã e amendoim, recheio de avelã e finalização crocante.",
      fullDesc: "Trufado com creme de avelã e amendoim e recheio de avelã e finalizado com creme de avelã e amendoim. Base padrão de Açaí artesanal.",
      layers: [
        "Base padrão: Açaí (outros cremes sob encomenda — 1 dia)",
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
      shortDesc: "Trufado com mousse de maracujá, 2 recheios e toque especial de creme de avelã.",
      fullDesc: "Trufado com mousse de maracujá + 2 recheios de mousse de maracujá + finalizado com mousse de maracujá e creme de avelã. Base padrão de Açaí.",
      layers: [
        "Base padrão: Açaí (outros cremes sob encomenda — 1 dia)",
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
      shortDesc: "Trufado com creme de leitinho, 2 recheios de leitinho e cobertura extra de leite em pó.",
      fullDesc: "Trufado com creme de leitinho + 2 recheios de leitinho + 1 leite em pó, finalizado com creme de leitinho + leite em pó. Base padrão de Açaí.",
      layers: [
        "Base padrão: Açaí (outros cremes sob encomenda — 1 dia)",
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
      shortDesc: "Trufado com delícia de abacaxi, 2 recheios cremosos e finalização tropical.",
      fullDesc: "Trufado com delícia de abacaxi + 2 recheios de delícia de abacaxi + finalizado com delícia de abacaxi. Base padrão de Açaí.",
      layers: [
        "Base padrão: Açaí (outros cremes sob encomenda — 1 dia)",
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
      shortDesc: "Trufado com creme de pistache nobre, 2 recheios e finalização intensa de pistache.",
      fullDesc: "Trufado com creme de pistache + 2 recheios de creme de pistache + finalizado com creme de pistache. Base padrão de Açaí.",
      layers: [
        "Base padrão: Açaí (outros cremes sob encomenda — 1 dia)",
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
      subtitle: "Monte do seu jeito • 200 ml",
      category: "tradicional",
      categoryLabel: "Açaí Tradicional",
      size: "200 ml",
      price: 8.0,
      rating: "4.9",
      badge: "Clássico",
      shortDesc: "2 cremes + 2 acompanhamentos tradicionais + 1 cobertura à escolha.",
      image: "assets/images/hero-acai.jpg",
      tileBg: "#F7F2F7",
      actionType: "builder",
      route: "#montar/trad/200"
    },
    {
      id: "trad-300",
      name: "Açaí Tradicional 300 ml",
      subtitle: "Monte do seu jeito • 300 ml",
      category: "tradicional",
      categoryLabel: "Açaí Tradicional",
      size: "300 ml",
      price: 13.0,
      rating: "5.0",
      badge: "Favorito",
      shortDesc: "2 cremes + 3 acompanhamentos tradicionais + 1 cobertura à escolha.",
      image: "assets/images/hero-acai.jpg",
      tileBg: "#F7F2F7",
      actionType: "builder",
      route: "#montar/trad/300"
    },
    {
      id: "trad-500",
      name: "Açaí Tradicional 500 ml",
      subtitle: "Monte do seu jeito • 500 ml",
      category: "tradicional",
      categoryLabel: "Açaí Tradicional",
      size: "500 ml",
      price: 17.0,
      rating: "5.0",
      badge: "Grande",
      shortDesc: "2 cremes + 5 acompanhamentos tradicionais + 1 cobertura à escolha.",
      image: "assets/images/hero-acai.jpg",
      tileBg: "#F7F2F7",
      actionType: "builder",
      route: "#montar/trad/500"
    },
    {
      id: "gour-200",
      name: "Açaí Gourmet 200 ml",
      subtitle: "Recheio + Fruta • 200 ml",
      category: "gourmet",
      categoryLabel: "Açaí Gourmet",
      size: "200 ml",
      price: 10.0,
      rating: "4.9",
      badge: "Gourmet",
      shortDesc: "2 cremes + 2 acompanhamentos + 1 recheio gourmet + 1 cobertura + 1 fruta.",
      image: "assets/images/acai-gourmet.jpg",
      tileBg: "#FFFAF4",
      actionType: "builder",
      route: "#montar/gour/200"
    },
    {
      id: "gour-300",
      name: "Açaí Gourmet 300 ml",
      subtitle: "Recheio + Fruta • 300 ml",
      category: "gourmet",
      categoryLabel: "Açaí Gourmet",
      size: "300 ml",
      price: 15.0,
      rating: "5.0",
      badge: "Gourmet",
      shortDesc: "2 cremes + 3 acompanhamentos + 1 recheio gourmet + 1 cobertura + 1 fruta.",
      image: "assets/images/acai-gourmet.jpg",
      tileBg: "#FFFAF4",
      actionType: "builder",
      route: "#montar/gour/300"
    },
    {
      id: "gour-500",
      name: "Açaí Gourmet 500 ml",
      subtitle: "Recheio + Fruta • 500 ml",
      category: "gourmet",
      categoryLabel: "Açaí Gourmet",
      size: "500 ml",
      price: 20.0,
      rating: "5.0",
      badge: "Completo",
      shortDesc: "3 cremes + 4 acompanhamentos + 1 recheio gourmet + 1 cobertura + 1 fruta.",
      image: "assets/images/acai-gourmet.jpg",
      tileBg: "#FFFAF4",
      actionType: "builder",
      route: "#montar/gour/500"
    },
    {
      id: "acai-garrafa-400",
      name: "Açaí na Garrafa 400 ml",
      subtitle: "Pronto para levar • 400 ml",
      category: "especiais",
      categoryLabel: "Garrafa & Milk Shake",
      size: "400 ml",
      price: 13.0,
      rating: "4.9",
      badge: "Prático",
      shortDesc: "Camadas generosas de açaí cremoso, leite em pó e leite condensado na garrafa.",
      image: "assets/images/acai-garrafa.jpg",
      tileBg: "#F7F2F7",
      actionType: "garrafa",
      route: "#montar/garrafa"
    },
    {
      id: "milk-shake-400",
      name: "Milk Shake 400 ml",
      subtitle: "Personalizável • 400 ml",
      category: "especiais",
      categoryLabel: "Garrafa & Milk Shake",
      size: "400 ml",
      price: 13.0,
      rating: "4.9",
      badge: "Cremoso",
      shortDesc: "Escolha qualquer um dos nossos 9 sabores de creme e sua cobertura preferida.",
      image: "assets/images/milkshake.jpg",
      tileBg: "#FFEEEE",
      actionType: "milkshake",
      route: "#montar/milkshake"
    }
  ];

  const CATEGORIES = [
    {
      id: "premium",
      shortName: "Copos Trufados",
      tagline: "400 ml • 5 sabores exclusivos",
      image: "assets/images/premium-ferrero.jpg",
      route: "#premium"
    },
    {
      id: "tradicional",
      shortName: "Açaí Tradicional",
      tagline: "200 ml, 300 ml e 500 ml",
      image: "assets/images/hero-acai.jpg",
      route: "#montar/trad/200"
    },
    {
      id: "gourmet",
      shortName: "Açaí Gourmet",
      tagline: "Com recheio nobre e fruta",
      image: "assets/images/acai-gourmet.jpg",
      route: "#montar/gour/300"
    },
    {
      id: "especiais",
      shortName: "Garrafa & Shake",
      tagline: "400 ml por apenas R$ 13,00",
      image: "assets/images/milkshake.jpg",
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

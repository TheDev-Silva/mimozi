export interface ProductModel {
  id: string;
  title: string;
  subtitle?: string;
  type: "catalogo" | "promocao"; // Identifica se é do catálogo ou promo especial
  theme?: string;
  format?: "quadrado" | "redondo" | "conjunto" | "combo";
  badge?: string;
  image: string;
  images?: string[];
  price?: number; // Preço unitário numérico para facilitar o carrinho
  minQuantity?: number;
  isCombo?: boolean;
  combos?: { label: string; qtd: number; precoTotal: number }[];
  beneficios?: string[];
  observacaoEntrega?: string;
  corDestaque?: string;
  targetUrl?: string;
}

export const CATEGORIES = [
  { id: "todos", label: "Todos os Produtos" },
  { id: "inauguracao", label: "Combos de Inauguração" },
  { id: "eventos", label: "Lembrancinhas p/ Eventos" },
  { id: "polaroid_vintage", label: "Polaroid Vintage" },
  { id: "datas_especiais", label: "Datas Especiais" },
  { id: "pets", label: "Pets & Bichinhos" },
];

export const FORMATS = [
  { id: "todos", label: "Todos" },
  { id: "combo", label: "Combos Especiais" },
  { id: "conjunto", label: "Combo Perfeito" },
  { id: "quadrado", label: "Quadrado 5x5cm" },
  { id: "redondo", label: "Redondo 5cm" },
];

export const menuDescont = [
  {
    id: "1",
    quantity: "1 a 5 un",
    descountLabel: "Valor Base",
    label: "Sem desconto",
  },
  {
    id: "2",
    quantity: "6 a 15 un",
    descountLabel: "15% OFF",
    label: "Mais pedido",
  },
  {
    id: "3",
    quantity: "16 a 49 un",
    descountLabel: "30% OFF",
    label: "Festas & Chá",
  },
  {
    id: "4",
    quantity: "100+ un",
    descountLabel: "50% OFF",
    label: "Eventos VIP",
  },
];

export const ALL_PRODUCTS: ProductModel[] = [
  // ==========================================
  // 1. PROMOÇÕES / COMBOS ESPECIAIS
  // ==========================================
  {
    id: "inauguracao",
    title: "Combos Especiais de Inauguração",
    subtitle: "Pequenos detalhes, grandes memórias ❤️",
    type: "promocao",
    image: "/banners/inauguracao.jpg",
    price: 12.9,
    minQuantity: 1,
    isCombo: true,
    combos: [
      { label: "1 Foto Ímã", qtd: 1, precoTotal: 12.9 },
      { label: "Kit 3 Foto Ímãs", qtd: 3, precoTotal: 34.9 },
      { label: "Kit 5 Foto Ímãs", qtd: 5, precoTotal: 59.9 },
      { label: "Kit 10 Foto Ímãs", qtd: 10, precoTotal: 104.9 },
    ],
    beneficios: [
      "Garanta seu pedido com apenas 50% de sinal (garantia para iniciar)",
      "Presente criativo e lembranças que duram",
      "Decora sua geladeira com alta qualidade de impressão",
    ],
    observacaoEntrega: "Entregas a partir de 14/11",
    corDestaque: "bg-[#E51571]",
    targetUrl: "/details?id=inauguracao",
  },
  {
    id: "eventos",
    title: "Lembrancinhas Personalizadas para Evento",
    subtitle: "Transforme sua festa em uma lembrança inesquecível!",
    type: "promocao",
    image: "/banners/lembrancinhas.jpg",
    price: 9.0,
    minQuantity: 20,
    beneficios: [
      "Ímã acompanhado de cartão personalizado com o tema da sua festa",
      "Qualidade incrível de acabamento e impressão",
      "Lembrança que o seu convidado ama e guarda",
    ],
    observacaoEntrega: "Pedido mínimo a partir de 20 unidades",
    corDestaque: "bg-purple-700",
    targetUrl: "/details?id=eventos",
  },
  {
    id: "polaroid",
    title: "Ímãs Polaroid Personalizados (7x10 cm)",
    subtitle: "Transformando suas fotos em lembranças especiais!",
    type: "promocao",
    image: "/banners/polaroid.jpg",
    price: 4.0,
    minQuantity: 20,
    beneficios: [
      "Ímã 7x10 cm personalizado com o tema da sua festa ou foto",
      "Qualidade incrível com acabamento impecável",
      "Tamanho perfeito de 7x10 cm para geladeiras e murais",
    ],
    observacaoEntrega: "Pedido mínimo a partir de 20 unidades",
    corDestaque: "bg-amber-600",
    targetUrl: "/details?id=polaroid",
  },

  // ==========================================
  // 2. MOLDES DO CATÁLOGO
  // ==========================================
  {
    id: "1",
    title: "Pra Recordar",
    subtitle: "Uma Boa Companhia",
    type: "catalogo",
    theme: "polaroid_vintage",
    format: "quadrado",
    badge: "Mais Amado",
    image: "/quadrado/polaroid-1-quadrado.jpeg",
    images: [
      "/quadrado/polaroid-1-quadrado.jpeg",
      "/quadrado/polaroid-1-redondo.jpeg",
      "/mockups/polaroid-1.jpeg",
    ],
    price: 4.5,
    minQuantity: 1,
    targetUrl: "/details?id=1",
  },
  {
    id: "2",
    title: "Pra Recordar",
    subtitle: "Sempre Em Boa Companhia",
    type: "catalogo",
    theme: "polaroid_vintage",
    format: "redondo",
    badge: "Mais Amado",
    image: "/quadrado/polaroid-1-redondo.jpeg",
    price: 4.5,
    minQuantity: 1,
    targetUrl: "/details?id=2",
  },
  {
    id: "1.2",
    title: "Pra Recordar",
    subtitle: "Sempre Em Boa Companhia",
    type: "catalogo",
    theme: "polaroid_vintage",
    format: "conjunto",
    badge: "Par Perfeito",
    image: "/mockups/polaroid-1.jpeg",
    price: 4.5,
    minQuantity: 1,
    targetUrl: "/details?id=1.2",
  },
  {
    id: "3",
    title: "Vivendo A Calmaria",
    subtitle: "Dia Calmo",
    type: "catalogo",
    theme: "polaroid_vintage",
    format: "quadrado",
    badge: "Mais Amado",
    image: "/quadrado/polaroid-2-quadrado.jpeg",
    price: 4.5,
    minQuantity: 1,
    targetUrl: "/details?id=3",
  },
  {
    id: "4",
    title: "Vivendo A Calmaria",
    type: "catalogo",
    subtitle: "Dia Calmo",
    theme: "polaroid_vintage",
    format: "redondo",
    badge: "Mais Amado",
    image: "/quadrado/polaroid-2-redondo.jpeg",
    price: 4.5,
  },
  {
    id: "3.4",
    title: "Vivendo A Calmaria",
    type: "catalogo",
    subtitle: "Dia Calmo",
    theme: "polaroid_vintage",
    format: "conjunto",
    badge: "Par Perfeito",
    image: "/mockups/polaroid-2.jpeg",
    price: 4.5,
  },
  {
    id: "15",
    title: "Momento Pet Especial",
    subtitle: "Seu pet eternizado",
    type: "catalogo",
    theme: "pets",
    format: "quadrado",
    image: "/quadrado/pets-1-quadrado.png",
    price: 4.9,
    minQuantity: 1,
    targetUrl: "/details?id=15",
  },
];

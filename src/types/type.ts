// types.ts
export interface ProductMedia {
  id?: string;
  url: string;
  isMain?: boolean;
  sortOrder?: number;
  description?: string | null;
}

export type DeliveryOptions = "Retirada" | "Entrega" | "Retirada ou Entrega";

export interface Product {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  type: "CATALOGO" | "PROMOCAO";
  theme?: string | null;
  format?: string | null;
  badge?: string | null;
  basePrice: number | string;
  minQuantity: number;
  stock: number;
  isActive: boolean;
  requiresDeposit: boolean;
  acceptsPix?: boolean;
  acceptsCard?: boolean;
  maxInstallments?: number | null;
  installmentNote?: string | null;
  deliveryNote?: DeliveryOptions[];
  highlightColor?: string | null;
  benefits?: string[];
  media?: ProductMedia[];
  imageUrl?: string;
}

export type MenuSection =
  | "overview"
  | "catalogo"
  | "campanhas"
  | "estoque"
  | "pedidos"
  | "clientes"
  | "novo";

export function getSortedMediaUrls(product: Product): string[] {
  const sorted = [...(product.media || [])].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
  );
  const urls = sorted.map((m) => m.url.trim()).filter(Boolean);
  return Array.from(new Set(urls));
}

export function getMainImageUrl(product: Product): string {
  const sorted = [...(product.media || [])].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
  );
  const main = sorted.find((m) => m.isMain)?.url?.trim();
  return main || sorted[0]?.url?.trim() || "";
}

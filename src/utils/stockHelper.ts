export interface StockCheckInput {
  productId: string;
  productStock: number;
  selectedFormat?: string | null;
  mediaList?: Array<{ format?: string | null; stock?: number | null }>;
  comboQuantity?: number | null; // Ex: Kit 5 Foto Ímãs = 5
  cartItems: Array<{
    id: string;
    productId?: string;
    quantidade: number;
    totalUnidades?: number;
    format?: string;
    detalhes?: string;
  }>;
}

export function calculateProductAvailability({
  productId,
  productStock,
  selectedFormat,
  mediaList = [],
  comboQuantity,
  cartItems,
}: StockCheckInput) {
  // 1. Verifica se o formato selecionado tem estoque próprio em ProductMedia
  const matchingMedia = selectedFormat
    ? mediaList.find(
        (m) => m.format?.toLowerCase() === selectedFormat.toLowerCase(),
      )
    : undefined;

  const baseStock =
    matchingMedia && typeof matchingMedia.stock === "number"
      ? Math.min(productStock, matchingMedia.stock)
      : productStock;

  // 2. Define quantas unidades físicas cada "1x" consome
  const isConjunto = selectedFormat?.toLowerCase() === "conjunto";
  const unitsPerClick =
    comboQuantity && comboQuantity > 0 ? comboQuantity : isConjunto ? 2 : 1;

  // 3. Soma quantas unidades físicas deste produto (e formato, se aplicável) já estão no carrinho
  const unitsInCart = cartItems.reduce((acc, item) => {
    const itemProdId = item.productId || item.id.split("-")[0];
    if (itemProdId !== productId) return acc;

    // Se a mídia tem estoque próprio por formato, filtra pelo mesmo formato no carrinho
    if (
      matchingMedia &&
      typeof matchingMedia.stock === "number" &&
      item.format &&
      item.format.toLowerCase() !== selectedFormat?.toLowerCase()
    ) {
      return acc;
    }

    const itemIsConjunto =
      item.format?.toLowerCase() === "conjunto" ||
      item.detalhes?.toLowerCase().includes("conjunto");

    const physical = item.totalUnidades
      ? item.totalUnidades * item.quantidade
      : itemIsConjunto
        ? item.quantidade * 2
        : item.quantidade;

    return acc + physical;
  }, 0);

  const remainingPhysicalUnits = Math.max(0, baseStock - unitsInCart);
  const maxSelectableQuantity = Math.floor(
    remainingPhysicalUnits / unitsPerClick,
  );

  return {
    baseStock,
    unitsPerClick,
    unitsInCart,
    remainingPhysicalUnits,
    maxSelectableQuantity,
    isOutOfStock: maxSelectableQuantity <= 0,
  };
}

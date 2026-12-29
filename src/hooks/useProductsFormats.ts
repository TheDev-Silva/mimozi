import { useEffect, useMemo, useState } from "react";

export type FormatChoice = "quadrado" | "redondo" | "conjunto";

export interface GallerySlide {
  url: string;
  caption?: string | null;
  stock?: number | null;
}

export function useProductFormats(
  gallery: GallerySlide[],
  fallbackStock: number,
  activeIndex: number,
  onSelectIndex: (index: number) => void,
) {
  const [selectedFormat, setSelectedFormat] =
    useState<FormatChoice>("quadrado");
  const [stockOption, setStockOption] = useState<FormatChoice>("quadrado");

  const { mediaMap, imageMap } = useMemo(() => {
    const findItem = (keyword: string) =>
      gallery.find(
        (item) =>
          item.url.toLowerCase().includes(keyword) ||
          item.caption?.toLowerCase().includes(keyword),
      ) ?? null;

    const square = findItem("quadrado") || gallery[0] || null;
    const round = findItem("redondo") || gallery[1] || square;
    const conjunto = findItem("conjunto") || gallery[2] || square || round;

    return {
      mediaMap: {
        quadrado: square,
        redondo: round,
        conjunto,
      },
      imageMap: {
        quadrado: square?.url || "",
        redondo: round?.url || square?.url || "",
        conjunto: conjunto?.url || square?.url || round?.url || "",
      } satisfies Record<FormatChoice, string>,
    };
  }, [gallery]);

  // Sincroniza o formato quando o usuário muda a foto pela miniatura ou setas
  useEffect(() => {
    const slideUrl = gallery[activeIndex]?.url;
    if (!slideUrl) return;

    if (slideUrl === imageMap.conjunto && gallery.length >= 3) {
      setSelectedFormat("conjunto");
      setStockOption("conjunto");
    } else if (slideUrl === imageMap.redondo && gallery.length >= 2) {
      setSelectedFormat("redondo");
      setStockOption("redondo");
    } else if (slideUrl === imageMap.quadrado) {
      setSelectedFormat("quadrado");
      setStockOption("quadrado");
    }
  }, [activeIndex, gallery, imageMap]);

  function selectFormat(format: FormatChoice) {
    setSelectedFormat(format);
    setStockOption(format);

    const targetUrl = imageMap[format];
    if (!targetUrl) return;

    const idx = gallery.findIndex((item) => item.url === targetUrl);
    if (idx !== -1) onSelectIndex(idx);
  }

  const activeStock = useMemo(() => {
    const base = Math.max(0, Number(fallbackStock || 0));
    const squareStock = Number(mediaMap.quadrado?.stock ?? base);
    const roundStock = Number(mediaMap.redondo?.stock ?? base);

    if (stockOption === "quadrado") return Math.max(0, squareStock);
    if (stockOption === "redondo") return Math.max(0, roundStock);

    // Conjunto consome 1 quadrado + 1 redondo (ou usa estoque próprio se informado)
    if (mediaMap.conjunto?.stock != null) {
      return Math.max(0, Number(mediaMap.conjunto.stock));
    }
    return Math.max(0, Math.min(squareStock, roundStock));
  }, [fallbackStock, mediaMap, stockOption]);

  return {
    selectedFormat,
    stockOption,
    imageMap,
    activeStock,
    selectFormat,
  };
}

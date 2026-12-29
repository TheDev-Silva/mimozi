"use client";

import { InnerImageZoom } from "react-inner-image-zoom";
import "react-inner-image-zoom/lib/styles.min.css";
import React, { useEffect, useMemo, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  QrCode,
  CreditCard,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import ImageZoom from "@/src/components/ImageZoom";
import { useCart } from "../contex/CartContext";
import {
  FormatChoice,
  GallerySlide,
  useProductFormats,
} from "@/src/hooks/useProductsFormats";
import { useSession } from "next-auth/react";
import { Header } from "@/src/components/layout/Header";
import { checkFortalezaLocation } from "@/src/utils/locationHelper";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333";

interface ProductMedia {
  id: string;
  url: string;
  isMain?: boolean;
  sortOrder?: number;
  description?: string | null;
  stock?: number | string | null;
}

interface ProductCombo {
  id: string;
  label: string;
  quantity: number;
  totalPrice: number | string;
}

interface ProductDetail {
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
  deliveryNote?: string | null;
  highlightColor?: string | null;
  benefits?: string[];
  media?: ProductMedia[];
  combos?: ProductCombo[];
}

function sanitizeImageUrl(url?: string | null): string {
  if (!url) return "";
  return url.trim().replace(/^\/+(https?:\/\/)/i, "$1");
}

function ProductDetailsContent() {
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug") || searchParams.get("id") || "";
  const { data: session, status } = useSession();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeIndex, setActiveIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedComboId, setSelectedComboId] = useState<string | null>(null);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const { cart, addToCart, selectedShipping, structuredAddress } = useCart();
  const [addedFeedback, setAddedFeedback] = useState(false);

  const locationStatus = checkFortalezaLocation({
    selectedShipping,
    zipCode: structuredAddress?.zipCode,
    city: structuredAddress?.city,
  });

  const productAllowsDeposit = Boolean(
    product?.requiresDeposit || product?.slug === "inauguracao",
  );

  useEffect(() => {
    if (status === "authenticated" && (session as any)?.backendToken) {
      localStorage.setItem("@mimozi_token", (session as any).backendToken);
    }
  }, [status, session]);

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      if (!slug) {
        setError("Produto não informado.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      try {
        const res = await fetch(
          `${API_URL}/products/${encodeURIComponent(slug)}`,
        );
        if (!res.ok) {
          throw new Error("Não foi possível carregar os detalhes do item.");
        }
        const data: ProductDetail = await res.json();
        if (!active) return;

        setProduct(data);
        setActiveIndex(0);
        setQuantity(Math.max(1, data.minQuantity || 1));

        if (data.combos && data.combos.length > 0) {
          setSelectedComboId(data.combos[0].id);
        } else {
          setSelectedComboId(null);
        }
      } catch (err: unknown) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Erro ao carregar produto.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProduct();
    return () => {
      active = false;
    };
  }, [slug]);

  const gallery = useMemo<GallerySlide[]>(() => {
    if (!product?.media || product.media.length === 0) return [];
    const sorted = [...product.media].sort(
      (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
    );
    const mainFirst = [
      ...sorted.filter((m) => m.isMain),
      ...sorted.filter((m) => !m.isMain),
    ];

    const seen = new Set<string>();
    const items: GallerySlide[] = [];

    for (const item of mainFirst) {
      const clean = sanitizeImageUrl(item.url);
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        items.push({
          url: clean,
          caption: item.description,
          stock:
            item.stock !== undefined && item.stock !== null && item.stock !== ""
              ? Number(item.stock)
              : null,
        });
      }
    }

    return items;
  }, [product]);

  const { selectedFormat, imageMap, activeStock, selectFormat } =
    useProductFormats(
      gallery,
      product?.stock ?? 0,
      activeIndex,
      setActiveIndex,
    );

  const currentSlide = gallery[activeIndex] || gallery[0];

  const selectedCombo = useMemo(() => {
    if (product?.type === "PROMOCAO" && product.combos?.length) {
      return (
        product.combos.find((c) => c.id === selectedComboId) ||
        product.combos[0]
      );
    }
    return null;
  }, [product, selectedComboId]);

  const formatMultiplier = selectedFormat === "conjunto" ? 2 : 1;
  const unitsPerStep = selectedCombo
    ? selectedCombo.quantity
    : formatMultiplier;

  // Desconta unidades físicas desse produto já adicionadas ao carrinho
  const unitsAlreadyInCart = useMemo(() => {
    if (!product) return 0;
    return cart.reduce((acc, item) => {
      const itemProductId = item.id.split("-")[0];
      if (itemProductId !== product.id) return acc;

      const itemUnits =
        typeof item.totalUnidades === "number" && item.totalUnidades > 0
          ? item.totalUnidades
          : item.detalhes?.toLowerCase().includes("conjunto")
            ? item.quantidade * 2
            : item.quantidade;

      return acc + itemUnits;
    }, 0);
  }, [cart, product]);

  const totalAvailableStock = Math.max(0, activeStock);
  const availableStockForSelection = Math.max(
    0,
    totalAvailableStock - unitsAlreadyInCart,
  );

  const maxAllowedQty = useMemo(() => {
    if (!product || !product.isActive || availableStockForSelection <= 0) {
      return 0;
    }
    if (selectedCombo) {
      return selectedCombo.quantity <= availableStockForSelection ? 1 : 0;
    }
    const minQty = Math.max(1, product.minQuantity || 1);
    const maxByStock = Math.floor(
      availableStockForSelection / formatMultiplier,
    );
    if (maxByStock < minQty) {
      return maxByStock;
    }
    return maxByStock;
  }, [product, availableStockForSelection, selectedCombo, formatMultiplier]);

  // Ajusta quantidade automaticamente quando muda formato, combo ou estoque disponível
  useEffect(() => {
    if (!product) return;
    if (maxAllowedQty <= 0) {
      setQuantity(0);
      return;
    }
    const minQty = Math.max(1, product.minQuantity || 1);
    const targetMin = maxAllowedQty < minQty ? maxAllowedQty : minQty;

    setQuantity((prev) => {
      if (prev < targetMin) return targetMin;
      if (prev > maxAllowedQty) return maxAllowedQty;
      return prev;
    });
  }, [product, selectedFormat, selectedComboId, maxAllowedQty]);

  const unitPriceWithFormat =
    Number(product?.basePrice || 0) * formatMultiplier;

  const activePrice = useMemo(() => {
    if (!product) return 0;
    if (selectedCombo) {
      return Number(selectedCombo.totalPrice) * Math.max(1, quantity);
    }
    return unitPriceWithFormat * Math.max(1, quantity);
  }, [product, selectedCombo, quantity, unitPriceWithFormat]);

  const acceptsPix = product?.acceptsPix ?? true;
  const acceptsCard = product?.acceptsCard ?? false;
  const maxInstallments = product?.maxInstallments ?? null;

  const currentQuantity = useMemo(() => {
    if (!product) return 0;
    if (selectedCombo) {
      return selectedCombo.quantity * Math.max(1, quantity);
    }
    return Math.max(0, quantity) * formatMultiplier;
  }, [product, selectedCombo, quantity, formatMultiplier]);

  const QUANTIDADE_META = 30;
  const atingiuMeta = currentQuantity >= QUANTIDADE_META;

  function handlePrev() {
    if (gallery.length <= 1) return;
    setActiveIndex((prev) => (prev === 0 ? gallery.length - 1 : prev - 1));
  }

  function handleNext() {
    if (gallery.length <= 1) return;
    setActiveIndex((prev) => (prev >= gallery.length - 1 ? 0 : prev + 1));
  }

  function handleAddToCart() {
    if (!product || maxAllowedQty <= 0 || quantity <= 0) return;

    const isCombo = Boolean(selectedCombo);
    const itemId = isCombo
      ? `${product.id}-${selectedCombo!.id}`
      : `${product.id}-${selectedFormat}`;

    const unitPrice = isCombo
      ? Number(selectedCombo!.totalPrice)
      : unitPriceWithFormat;

    const qtyToAdd = quantity;
    const totalPhysicalUnits = isCombo
      ? selectedCombo!.quantity * qtyToAdd
      : qtyToAdd * formatMultiplier;

    if (totalPhysicalUnits > availableStockForSelection) return;

    const formatLabelMap: Record<FormatChoice, string> = {
      quadrado: "Quadrado",
      redondo: "Redondo",
      conjunto: "Conjunto (1 Quadrado + 1 Redondo)",
    };

    const formatLabel = formatLabelMap[selectedFormat];

    const detalhesTexto = isCombo
      ? `${selectedCombo!.label} (${totalPhysicalUnits} un.)`
      : [formatLabel, product.theme].filter(Boolean).join(" • ");

    const itemImage = isCombo
      ? currentSlide?.url || gallery[0]?.url || ""
      : imageMap[selectedFormat] || currentSlide?.url || "";

    addToCart({
      id: itemId,
      titulo: isCombo
        ? `${product.title} — ${selectedCombo!.label}`
        : `${product.title} (${formatLabel})`,
      precoUnitario: unitPrice,
      quantidade: qtyToAdd,
      tipo: isCombo ? "combo" : ("catalogo" as any),
      detalhes: detalhesTexto,
      imagem: itemImage,
      requiresDeposit: product.requiresDeposit,
      totalUnidades: totalPhysicalUnits,
      stock: totalAvailableStock,
      minQuantity: product.minQuantity,
    });

    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fdf8fc] flex items-center justify-center p-6 text-sm text-gray-500">
        Carregando detalhes...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-[#fdf8fc] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white p-6 rounded-2xl border border-pink-100 text-center space-y-3">
          <p className="font-bold text-gray-800">Item indisponível</p>
          <p className="text-sm text-gray-500">
            {error || "Produto não encontrado."}
          </p>
        </div>
      </div>
    );
  }

  const remainingStock = Math.max(0, availableStockForSelection);
  const isOutOfStock =
    !product.isActive || totalAvailableStock <= 0 || maxAllowedQty <= 0;

  const minSelectableQty =
    maxAllowedQty < Math.max(1, product.minQuantity || 1)
      ? maxAllowedQty
      : Math.max(1, product.minQuantity || 0);

  return (
    <>
      <Header fixed={false} />
      <div className=" bg-[#fdf8fc] py-6 px-4 sm:px-6 font-fredoka pt-4">
        <div className="max-w-8xl mx-auto rounded-3xl border border-pink-100 shadow-sm p-5 sm:p-4 grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* COLUNA ESQUERDA: MINIATURAS + CARROSSEL COM ZOOM */}
          <div className="flex flex-col-reverse sm:flex-row gap-3">
            {gallery.length > 1 && (
              <div className="flex sm:flex-col gap-2.5 overflow-x-auto sm:overflow-y-auto sm:max-h-screen shrink-0">
                {gallery.map((item, idx) => {
                  const isSelected = idx === activeIndex;
                  return (
                    <button
                      key={`${item.url}-${idx}`}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 transition shrink-0 cursor-pointer ${
                        isSelected
                          ? "border-[#f374d3] ring-2 ring-pink-200"
                          : "border-gray-200 opacity-75 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={item.url}
                        alt={`${product.title} - foto ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}

            <div className="relative flex-1 bg-gray-100 rounded-2xl overflow-hidden aspect-square max-h-screen flex items-center justify-center group">
              {currentSlide?.url ? (
                <>
                  <InnerImageZoom
                    src={currentSlide.url}
                    zoomType="hover"
                    zoomPreload={true}
                    className="w-110 h-110 object-contain transition-transform duration-300 cursor-zoom-in"
                  />

                  <button
                    type="button"
                    onClick={() => setIsZoomOpen(true)}
                    aria-label="Ampliar imagem"
                    className="absolute top-3 right-3 min-w-9 h-9 px-4 py-1 rounded-full bg-white/80 text-gray-700 flex items-center justify-center shadow-sm hover:bg-white transition cursor-pointer"
                  >
                    <span>ABRIR</span>
                  </button>
                </>
              ) : (
                <span className="text-xs text-gray-400">Sem imagem</span>
              )}

              {gallery.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Foto anterior"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-gray-800 shadow flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Próxima foto"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-gray-800 shadow flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight size={18} />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* COLUNA DIREITA: INFORMAÇÕES, DESCRIÇÃO E PAGAMENTO */}
          <div className="flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {product.badge && (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-pink-50 text-primary">
                    {product.badge}
                  </span>
                )}
                {product.theme && (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">
                    {product.theme}
                  </span>
                )}
              </div>

              <div>
                <h1 className="text-2xl sm:text-xl font-extrabold text-gray-800">
                  {product.title}
                </h1>
                {product.subtitle && (
                  <p className="text-sm text-gray-500 mt-1">
                    {product.subtitle}
                  </p>
                )}
              </div>

              <div className="text-2xl font-extrabold text-primary">
                R$ {activePrice.toFixed(2).replace(".", ",")}
                {product.type === "CATALOGO" && quantity === 1 && (
                  <span className="text-xs font-normal text-gray-400 ml-2">
                    {selectedFormat === "conjunto"
                      ? "/ PAR (1 QUADRADO + 1 REDONDO)"
                      : "/ UNIDADE"}
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase text-gray-600">
                  Formato / Modelo
                </p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["quadrado", "Quadrado"],
                      ["redondo", "Redondo"],
                      ["conjunto", "Conjunto (Par • 2x valor)"],
                    ] as [FormatChoice, string][]
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => selectFormat(value)}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                        selectedFormat === value
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-row bg-primary/10 border border-primary w-full rounded-2xl p-2">
                <h1 className="text-primary font-bold tracking-widest text-xs text-center">
                  ATENÇÃO:
                </h1>
                <span className="text-[10px] text-center">
                  {" "}
                  * Foto meramente ilustrativa. A Escolha da(s) Sua(s) imagem(s)
                  que serão usadas ao modelo / formato escolhido.
                </span>
              </div>

              {product.description && (
                <p className="text-sm text-black leading-relaxed whitespace-pre-line p-2 rounded-lg bg-gray-200/80 border border-gray-100">
                  {product.description}
                </p>
              )}

              {/* Combos (Promoção) ou Quantidade (Catálogo) */}
              {product.type === "PROMOCAO" &&
              product.combos &&
              product.combos.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase text-gray-600">
                    Escolha o kit
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {product.combos.map((combo) => {
                      const active = combo.id === selectedComboId;
                      const comboFitsStock =
                        combo.quantity <= availableStockForSelection;
                      return (
                        <button
                          key={combo.id}
                          type="button"
                          disabled={!comboFitsStock}
                          onClick={() => setSelectedComboId(combo.id)}
                          className={`p-3 rounded-xl border text-left transition ${
                            !comboFitsStock
                              ? "border-gray-100 bg-gray-50 opacity-50 cursor-not-allowed"
                              : active
                                ? "border-[#f374d3] bg-pink-50/60 cursor-pointer"
                                : "border-gray-200 hover:border-gray-300 cursor-pointer"
                          }`}
                        >
                          <div className="text-sm font-bold text-gray-800">
                            {combo.label}
                          </div>
                          <div className="text-xs font-semibold text-[#d94eb8]">
                            R${" "}
                            {Number(combo.totalPrice)
                              .toFixed(2)
                              .replace(".", ",")}
                          </div>
                          {!comboFitsStock && (
                            <div className="text-[10px] font-bold text-red-500 mt-0.5">
                              Estoque insuficiente ({availableStockForSelection}{" "}
                              un.)
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3 justify-between">
                  <div className="flex flex-row gap-3 items-center">
                    <span className="text-xs font-bold uppercase text-gray-600">
                      Quantidade:
                    </span>
                    <div className="inline-flex items-center border border-gray-300 rounded-xl overflow-hidden">
                      <button
                        type="button"
                        disabled={isOutOfStock || quantity <= minSelectableQty}
                        onClick={() =>
                          setQuantity((q) => Math.max(minSelectableQty, q - 1))
                        }
                        className="px-3 py-1.5 text-sm font-bold text-gray-700 hover:bg-gray-100 disabled:opacity-40 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="px-4 py-1.5 text-sm font-bold text-gray-800">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        disabled={isOutOfStock || quantity >= maxAllowedQty}
                        onClick={() =>
                          setQuantity((q) => Math.min(maxAllowedQty, q + 1))
                        }
                        className="px-3 py-1.5 text-sm font-bold text-gray-700 hover:bg-gray-100 disabled:opacity-40 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-3 items-center text-gray-600 font-bold text-xs uppercase">
                    EM Estoque:
                    <span className="px-4 py-1.5 text-sm font-bold text-gray-800 border border-gray-300 rounded-full">
                      {remainingStock} / {totalAvailableStock}
                    </span>
                  </div>
                </div>
              )}

              {unitsPerStep > 1 && (
                <p className="text-xs text-gray-500">
                  Consome <strong>{currentQuantity} unidade(s)</strong> físicas
                  do estoque nesta seleção.
                </p>
              )}

              {/* Benefícios */}
              {product.benefits && product.benefits.length > 0 && (
                <ul className="space-y-1.5 pt-1">
                  {product.benefits.map((benefit, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs sm:text-sm text-gray-700"
                    >
                      <Sparkles
                        size={15}
                        className="text-[#f374d3] shrink-0 mt-0.5"
                      />
                      <span>teste {benefit}</span>
                    </li>
                  ))}
                </ul>
              )}

              {/* BLOCO DE FORMAS DE PAGAMENTO */}
              <div className="p-4 rounded-2xl bg-[#fdf8fc] border border-pink-100 space-y-2.5">
                <p className="text-xs font-bold uppercase text-gray-700">
                  Formas de Pagamento
                </p>

                {/* BLOCO DE FORMAS DE PAGAMENTO */}

                <div className="flex flex-wrap gap-2">
                  {acceptsPix && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <QrCode size={14} /> Pix à vista (100%)
                    </span>
                  )}

                  <div></div>
                  {acceptsCard && (
                    <>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                        <CreditCard size={14} /> Cartão - Consulte as Condições
                        de Parcelamento
                      </span>
                    </>
                  )}
                </div>

                {/* {acceptsCard &&
                  maxInstallments &&
                  maxInstallments > 1 &&
                  activePrice > 0 && (
                    <p className="text-xs font-semibold text-gray-700">
                      Ou {maxInstallments}x de R${" "}
                      {(activePrice / maxInstallments)
                        .toFixed(2)
                        .replace(".", ",")}
                    </p>
                  )} */}

                {/* Condição especial exclusiva para Fortaleza */}
                {locationStatus === "FORTALEZA" && (
                  <div className="p-3 rounded-xl bg-pink-50/80 border border-pink-200 space-y-1">
                    <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#d94eb8]">
                      <ShieldCheck size={15} className="shrink-0" />
                      <span>
                        Opção de Sinal de 50% (Exclusivo para Fortaleza)
                      </span>
                    </p>
                    <p className="text-[11px] text-gray-600 leading-relaxed">
                      Para entrega local ou retirada em{" "}
                      <strong>Fortaleza</strong>, caso prefira não pagar 100% à
                      vista no Pix ou no Cartão, você poderá escolher no
                      checkout iniciar a produção com{" "}
                      <strong>50% de sinal via Pix</strong> e pagar os 50%
                      restantes na entrega/retirada. Para envios fora de
                      Fortaleza, o pagamento é integral antes da postagem.
                    </p>
                  </div>
                )}

                {atingiuMeta && (
                  <div className="w-full p-4 bg-primary/10 border border-primary/60 rounded-xl">
                    <p className="text-[11px] text-primary">
                      <strong className="uppercase"> Atenção:</strong> Acima de{" "}
                      <strong className="uppercase ">
                        30 unidades de Bottons
                      </strong>{" "}
                      é necessário 5 dias para a produção (confecção) do mesmo
                      após compra confirmada.
                    </p>
                  </div>
                )}
              </div>

              {locationStatus === "FORTALEZA" && (
                <p className="text-xs text-gray-500">{product.deliveryNote}</p>
              )}
            </div>

            <div className="pt-2">
              <button
                type="button"
                disabled={isOutOfStock || quantity <= 0}
                onClick={handleAddToCart}
                className="w-full py-3.5 px-4 rounded-2xl bg-primary hover:bg-primary/80 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs sm:text-sm transition shadow-sm cursor-pointer uppercase tracking-wider"
              >
                {totalAvailableStock <= 0
                  ? "Formato Esgotado"
                  : isOutOfStock
                    ? "Limite Disponível Já Selecionado"
                    : addedFeedback
                      ? "✓ Adicionado ao Pacotinho!"
                      : `Adicionar ao Pacotinho — R$ ${activePrice.toFixed(2).replace(".", ",")}`}
              </button>
            </div>
          </div>
        </div>
        {isZoomOpen && currentSlide && (
          <ImageZoom
            imagem={{
              image: currentSlide.url,
              title: currentSlide.caption || product.title,
              format: product.format || "image",
            }}
            hasMultiple={gallery.length > 1}
            onPrev={handlePrev}
            onNext={handleNext}
            onClose={() => setIsZoomOpen(false)}
          />
        )}
      </div>
    </>
  );
}

export default function DetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#fdf8fc] flex items-center justify-center p-6 text-sm text-gray-500">
          Carregando...
        </div>
      }
    >
      <ProductDetailsContent />
    </Suspense>
  );
}

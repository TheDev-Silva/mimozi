"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Truck,
  ShoppingBag,
  CreditCard,
  QrCode,
} from "lucide-react";
import { Product, getSortedMediaUrls } from "../../types/type";
import { useCart } from "../contex/CartContext";
import { Header } from "@/src/components/layout/Header";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333"
).replace(/\/+$/, "");

function cleanUrl(raw?: string | null): string {
  if (!raw) return "";
  return raw.trim().replace(/^\/+(https?:\/\/)/i, "$1");
}

function CampanhaContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { addToCart } = useCart();

  const idParam = searchParams.get("id")?.trim() || "";
  const slugParam = searchParams.get("slug")?.trim() || "";

  const [campaign, setCampaign] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadCampaign() {
      if (!idParam && !slugParam) {
        setError("Nenhuma campanha selecionada.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const endpoint = idParam
          ? `${API_URL}/products/${encodeURIComponent(idParam)}`
          : `${API_URL}/products/slug/${encodeURIComponent(slugParam)}`;

        const res = await fetch(endpoint);

        if (!res.ok) {
          const listRes = await fetch(`${API_URL}/products`);
          if (listRes.ok) {
            const listData = await listRes.json();
            const items: Product[] = Array.isArray(listData)
              ? listData
              : listData.products || [];
            const found = items.find(
              (item) =>
                (idParam && item.id === idParam) ||
                (slugParam && item.slug === slugParam),
            );
            if (found) {
              if (active) {
                setCampaign(found);
                setQuantity(Math.max(1, Number(found.minQuantity || 1)));
                setSelectedImageIndex(0);
              }
              return;
            }
          }
          throw new Error("Campanha não encontrada.");
        }

        const data = await res.json();
        const item: Product = data.product ?? data;

        if (item.type === "CATALOGO") {
          const targetQuery = idParam
            ? `id=${encodeURIComponent(item.id)}`
            : `slug=${encodeURIComponent(item.slug)}`;
          router.replace(`/details?${targetQuery}`);
          return;
        }

        if (active) {
          setCampaign(item);
          setQuantity(Math.max(1, Number(item.minQuantity || 1)));
          setSelectedImageIndex(0);
        }
      } catch (err: unknown) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Não foi possível carregar a campanha.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadCampaign();
    return () => {
      active = false;
    };
  }, [idParam, slugParam, router]);

  const galleryUrls = useMemo(() => {
    if (!campaign) return [];
    const sorted = getSortedMediaUrls(campaign).map(cleanUrl).filter(Boolean);
    if (sorted.length > 0) return sorted;
    const single = cleanUrl(campaign.imageUrl);
    return single ? [single] : [];
  }, [campaign]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fdf8fc] flex items-center justify-center p-6">
        <p className="text-sm font-semibold text-gray-500">
          Carregando campanha especial...
        </p>
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="min-h-screen bg-[#fdf8fc] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-pink-100 text-center space-y-4 shadow-xs">
          <h1 className="text-xl font-extrabold text-gray-800">
            {error || "Campanha indisponível"}
          </h1>
          <p className="text-sm text-gray-500">
            Essa oferta pode ter encerrado ou o link está incompleto.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/40 text-white text-sm font-bold transition"
          >
            <ArrowLeft size={16} />
            <span>Voltar para a loja</span>
          </Link>
        </div>
      </div>
    );
  }

  const unitPrice = Number(campaign.basePrice || 0);
  const minQty = Math.max(1, Number(campaign.minQuantity || 1));
  const maxStock = Math.max(0, Number(campaign.stock ?? 0));
  const totalPrice = unitPrice * quantity;
  const depositAmount = campaign.requiresDeposit ? totalPrice * 0.5 : 0;
  const currentPhoto = galleryUrls[selectedImageIndex] || galleryUrls[0] || "";

  function handleChangeQuantity(next: number) {
    const upperLimit = maxStock > 0 ? maxStock : next;
    const clamped = Math.max(minQty, Math.min(next, upperLimit));
    setQuantity(clamped);
  }

  function handleAddCampaignToCart() {
    if (!campaign || maxStock <= 0) return;

    addToCart({
      id: `${campaign.id}-campanha`,
      productId: campaign.id,
      titulo: campaign.title,
      detalhes: `Campanha • Pedido mínimo: ${minQty} un.`,
      tipo: "campanha",
      precoUnitario: unitPrice,
      quantidade: quantity,
      totalUnidades: 1,
      imagem: currentPhoto,
      stock: maxStock,
      requiresDeposit: Boolean(campaign.requiresDeposit),
    } as any);

    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2500);
  }

  return (
    <>
      <Header fixed={false} />
      <div className=" bg-[#fdf8fc] py-6 px-4 sm:px-6 font-fredoka pt-4">
        {/* TOPO DA PÁGINA DE CAMPANHA */}
        <div className="bg-white border-b border-pink-100">
          <div className="max-w-8xl mx-auto px-4 md:px-16 py-4 flex items-center justify-between gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-gray-600 hover:text-primary transition"
            >
              <ArrowLeft size={16} />
              <span>Voltar para a vitrine</span>
            </Link>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-50 text-primary text-xs font-extrabold uppercase tracking-wide">
              <Sparkles size={13} />
              <span>Campanha & Evento</span>
            </span>
          </div>
        </div>

        {/* CONTEÚDO PRINCIPAL */}
        <main className="max-w-8xl mx-auto px-4 md:px-16 pt-8 font-fredoka">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* GALERIA PROMOCIONAL */}
            <div className="lg:col-span-6 space-y-2 flex">
              <div className="relative aspect-square rounded-3xl bg-white border border-pink-100 overflow-hidden shadow-xs">
                {currentPhoto ? (
                  <>
                    <img
                      src={currentPhoto}
                      alt={campaign.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain transition hover:scale-105 duration-500"
                    />
                    <span className="absolute bottom-0 left-0 right-0 bg-black/80 text-white text-xs py-2 px-4 text-center">
                      Imagem meramente ilustrativa
                    </span>
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-sm text-gray-400">
                    Imagem da campanha em breve
                  </div>
                )}

                {campaign.badge && (
                  <span className="absolute top-4 left-4 px-3.5 py-1.5 rounded-xl bg-white/95 text-primary text-xs font-extrabold shadow-xs border border-pink-100">
                    {campaign.badge}
                  </span>
                )}
              </div>

              {galleryUrls.length > 1 && (
                <div className="flex gap-2.5 overflow-x-auto pb-1">
                  {galleryUrls.map((url, idx) => (
                    <button
                      key={`${url}-${idx}`}
                      type="button"
                      onClick={() => setSelectedImageIndex(idx)}
                      className={`w-20 h-20 rounded-2xl overflow-hidden border-2 shrink-0 transition cursor-pointer ${
                        selectedImageIndex === idx
                          ? "border-[#f374d3] ring-2 ring-pink-100"
                          : "border-white opacity-75 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={url}
                        alt={`${campaign.title} ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* DETALHES E RESERVA DA CAMPANHA */}
            <div className="lg:col-span-6 bg-white rounded-3xl border border-pink-100 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="space-y-2">
                {campaign.theme && (
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">
                    {campaign.theme}
                  </p>
                )}

                <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 leading-tight">
                  {campaign.title}
                </h1>

                {campaign.subtitle && (
                  <p className="text-sm sm:text-base text-gray-500">
                    {campaign.subtitle}
                  </p>
                )}
              </div>

              {/* PREÇO E CONDIÇÃO MÍNIMA */}
              <div className="p-4 rounded-2xl bg-[#fdf8fc] border border-pink-100 flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-gray-500 block">
                    Valor unitário promocional
                  </span>
                  <strong className="text-2xl sm:text-3xl font-extrabold text-primary">
                    R$ {unitPrice.toFixed(2).replace(".", ",")}
                  </strong>
                </div>

                <div className="text-right">
                  <span className="inline-block px-3 py-1 rounded-full bg-pink-100/70 text-primary text-xs font-bold">
                    Pedido mínimo: {minQty}{" "}
                    {minQty === 1 ? "unidade" : "unidades"}
                  </span>
                  <p className="text-xs text-gray-500 mt-1">
                    {maxStock > 0
                      ? `+${maxStock} unidades disponíveis`
                      : "Esgotado no momento"}
                  </p>
                </div>
              </div>

              {campaign.description && (
                <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                  {campaign.description}
                </p>
              )}

              {/* BENEFÍCIOS DA CAMPANHA */}
              {Array.isArray(campaign.benefits) &&
                campaign.benefits.length > 0 && (
                  <div className="space-y-2">
                    <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                      O que está incluso na campanha
                    </h2>
                    <ul className="space-y-2">
                      {campaign.benefits.map((benefit, idx) => (
                        <li
                          key={`${benefit}-${idx}`}
                          className="flex items-center gap-2.5 text-sm text-gray-700"
                        >
                          <CheckCircle2
                            size={17}
                            className="text-emerald-500 shrink-0"
                          />
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

              {/* SELETOR DE QUANTIDADE */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-gray-600">
                    Quantidade do pedido
                  </label>
                  <span className="text-xs font-bold text-gray-700">
                    Total: R$ {totalPrice.toFixed(2).replace(".", ",")}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center rounded-xl border border-gray-200 bg-gray-50">
                    <button
                      type="button"
                      disabled={quantity <= minQty || maxStock <= 0}
                      onClick={() => handleChangeQuantity(quantity - 1)}
                      className="px-3.5 py-2 font-extrabold text-gray-700 hover:bg-gray-100 rounded-l-xl disabled:opacity-40 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="px-4 py-2 text-sm font-extrabold text-gray-900">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      disabled={
                        maxStock <= 0 || (maxStock > 0 && quantity >= maxStock)
                      }
                      onClick={() => handleChangeQuantity(quantity + 1)}
                      className="px-3.5 py-2 font-extrabold text-gray-700 hover:bg-gray-100 rounded-r-xl disabled:opacity-40 cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  {campaign.requiresDeposit && (
                    <span className="text-xs font-semibold text-primary">
                      Sinal de 50%: R${" "}
                      {depositAmount.toFixed(2).replace(".", ",")}
                    </span>
                  )}
                </div>
              </div>

              {/* BOTÃO PRINCIPAL DE AÇÃO */}
              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  disabled={maxStock <= 0}
                  onClick={handleAddCampaignToCart}
                  className="w-full py-3.5 px-6 rounded-2xl bg-primary hover:bg-primary/40 disabled:bg-gray-300 text-white font-extrabold text-sm shadow-xs inline-flex items-center justify-center gap-2 transition cursor-pointer disabled:cursor-not-allowed"
                >
                  <ShoppingBag size={18} />
                  <span>
                    {maxStock <= 0
                      ? "Campanha Esgotada"
                      : addedFeedback
                        ? "Adicionado ao Carrinho!"
                        : "Reservar / Adicionar Campanha"}
                  </span>
                </button>
              </div>

              {/* CONDIÇÕES DE PAGAMENTO E ENTREGA */}
              <div className="pt-4 border-t border-pink-100 space-y-2.5 text-xs text-gray-600">
                <div className="flex flex-wrap items-center gap-4">
                  {campaign.acceptsPix !== false && (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-gray-700">
                      <QrCode size={15} className="text-primary" />
                      Aceita Pix
                    </span>
                  )}
                  {campaign.acceptsCard && (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-gray-700">
                      <CreditCard size={15} className="text-primary" />
                      Cartão
                      {campaign.maxInstallments
                        ? ` em até ${campaign.maxInstallments}x`
                        : ""}
                    </span>
                  )}
                  {campaign.requiresDeposit && (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-gray-700">
                      <ShieldCheck size={15} className="text-primary" />
                      Produção sob sinal de 50%
                    </span>
                  )}
                </div>

                {campaign.installmentNote && (
                  <p className="text-gray-500">{campaign.installmentNote}</p>
                )}

                {campaign.deliveryNote && (
                  <p className="inline-flex items-center gap-1.5 text-gray-500">
                    <Truck size={14} className="text-primary shrink-0" />
                    <span>{campaign.deliveryNote}</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </>
  );
}

export default function CampanhaPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#fdf8fc] flex items-center justify-center p-6">
          <p className="text-sm font-semibold text-gray-500">Carregando...</p>
        </div>
      }
    >
      <CampanhaContent />
    </Suspense>
  );
}

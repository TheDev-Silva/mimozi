"use client";

import React, { useState, useEffect, Suspense } from "react";
import { Sparkles, ArrowRight, X } from "lucide-react";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333";

interface CampaignItem {
  id: string;
  type: "PROMO" | "CATALOGO";
  title: string;
  subtitle?: string;
  slug: string;
  basePrice: number;
  minQuantity: number;
  theme: string;
  badge?: string;
  deliveryNote?: string;
  imageUrl?: string;
  media?: { id: string; url: string; productId: string }[];
}

export function PromoBanner() {
  const [promosAtivas, setPromosAtivas] = useState<CampaignItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [loading, setLoading] = useState(true);

  // Busca as campanhas reais do Backend ao carregar o componente
  useEffect(() => {
    async function fetchCampaigns() {
      try {
        const res = await fetch(`${API_URL}/products`);
        if (res.ok) {
          const data = await res.json();
          // Filtra apenas itens do tipo PROMOCAO (Campanhas/Eventos) que estão ativos
          const promoItems = data.filter(
            (item: any) => item.type === "PROMOCAO" && item.isActive,
          );
          setPromosAtivas(promoItems);
        }
      } catch (err) {
        console.error("Erro ao carregar campanhas para o banner:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchCampaigns();
  }, []);

  // Intervalo do carrossel para alternar entre as campanhas ativas
  useEffect(() => {
    if (promosAtivas.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % promosAtivas.length);
    }, 6000);

    return () => clearInterval(interval);
  }, [promosAtivas.length]);

  // Se não estiver visível, estiver carregando ou não houver campanhas cadastradas, não exibe nada
  if (!isVisible || loading || promosAtivas.length === 0) return null;

  const promoAtual = promosAtivas[currentIndex];

  const imagemSrc =
    promoAtual.media?.[0]?.url ||
    promoAtual.imageUrl?.trim() ||
    "https://images.unsplash.com/photo-1513151233558-d860c5398176?w=800";

  return (
    <div className="w-full max-8xl mx-auto px-10 md:px-18 md:pt-5.5 pt-16 pb-2 font-fredoka">
      <div className="relative w-full rounded-3xl bg-linear-to-r from-pink-500 to-purple-600 text-white shadow-xl overflow-hidden transition-all duration-700 border border-white/20">
        {/* BOTÃO FECHAR */}
        <button
          onClick={() => setIsVisible(false)}
          className="absolute z-30 p-2 bg-black/20 hover:bg-black/40 right-4 top-4 backdrop-blur-md text-white rounded-full transition-colors cursor-pointer"
          title="Fechar banner"
          aria-label="Fechar banner"
        >
          <X size={16} />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12 items-center p-6 md:p-8 gap-6">
          {/* LADO ESQUERDO: TEXTOS E BOTÃO */}
          <div className="md:col-span-7 lg:col-span-8 flex flex-col items-start space-y-3 z-10 pr-6 md:pr-0">
            {/* Selo/Tag da Campanha */}
            {promoAtual.badge && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider backdrop-blur-md bg-white/20">
                <Sparkles size={14} /> {promoAtual.badge}
              </span>
            )}

            {/* Títulos */}
            <div>
              <h2 className="text-xl md:text-2xl font-bold leading-tight">
                {promoAtual.title}
              </h2>
              <p className="text-sm md:text-lg text-white/95 font-medium mt-1">
                {promoAtual.subtitle ||
                  "Edição limitada especial para a sua comemoração."}
              </p>
            </div>

            {/* Detalhes / Nota de Entrega */}
            {promoAtual.deliveryNote && (
              <div className="flex flex-col">
                <p className="text-xs md:text-sm text-white/90 bg-black/10 px-3.5 py-2 rounded-xl backdrop-blur-sm border border-white/10">
                  📌 {promoAtual.deliveryNote} -
                </p>
                <p className="text-[10px]">cód: {promoAtual.media?.[0].id}</p>
              </div>
            )}

            {/* BOTÃO DE AÇÃO (DIRECIONA PARA DETALHES OU WHATSAPP) */}

            <div className="flex pt-2 items-center gap-4">
              <Link
                href={`/campanha?id=${promoAtual.slug}&minQty=${promoAtual.minQuantity}&tipo=${promoAtual.theme || "evento"}`}
                className="inline-flex items-center justify-center gap-2 bg-white text-gray-900 px-6 py-3 rounded-full font-bold text-xs md:text-sm hover:bg-gray-100 hover:scale-105 transition-all shadow-lg cursor-pointer"
              >
                Garantir Campanha (A partir de R${" "}
                {Number(promoAtual.basePrice).toFixed(2)}){" "}
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>

          {/* LADO DIREITO: FOTO DO BANNER */}
          <div className="md:col-span-5 lg:col-span-4 flex justify-center items-center relative">
            <div className="relative w-44 h-44 md:w-56 md:h-56 rounded-2xl overflow-hidden shadow-2xl border-4 border-white/30 transform md:rotate-2 hover:rotate-0 transition-transform duration-300 bg-white/10 flex items-center justify-center">
              <img
                src={imagemSrc}
                alt={promoAtual.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  // Se a URL der erro, substitui por uma imagem padrão garantida
                  (e.currentTarget as HTMLImageElement).src =
                    "https://images.unsplash.com/photo-1513151233558-d860c5398176?w=800";
                }}
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/40 via-transparent to-transparent" />
            </div>
          </div>
        </div>

        {/* CONTROLES DO CARROSSEL (INDICADORES DE SLIDE) */}
        {promosAtivas.length > 1 && (
          <div className=" flex items-center gap-3 z-20">
            {/* Indicadores de Slide */}

            {promosAtivas.length > 1 && (
              <div className="absolute md:right-160 right-35 bottom-4 flex items-center gap-1.5 bg-black/20 backdrop-blur-md px-3 py-1.5 rounded-full">
                {promosAtivas.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === currentIndex ? "bg-white w-5" : "bg-white/40 w-2"
                    }`}
                    aria-label={`Ir para banner ${idx + 1}`}
                  />
                ))}
              </div>
            )}

            {/* Botão Fechar */}

            <button
              onClick={() => setIsVisible(false)}
              className="absolute p-1.5 bg-black/20 hover:bg-black/40 right-4 top-4 backdrop-blur-md text-white rounded-full transition-colors cursor-pointer"
              title="Fechar banner"
            >
              <X size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function DetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center font-fredoka text-primary">
          carregando promoções e Eventos...
        </div>
      }
    >
      <PromoBanner />
    </Suspense>
  );
}

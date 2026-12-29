"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333";

interface Product {
  id: string;
  title: string;
  subtitle?: string | null;
  slug: string;
  basePrice: number | string;
  theme?: string | null;
  format?: string | null;
  type: "PROMO" | "CATALOGO";
  badge?: string | null;
  minQuantity: number;
  stock: number;
  requiresDeposit: boolean;
  deliveryNote?: string | null;
  benefits?: string[];
  imageUrl?: string;
  media?: { url: string; isMain?: boolean }[];
}

function cleanImageUrl(url?: string) {
  if (!url)
    return "https://images.unsplash.com/photo-1513151233558-d860c5398176?w=800";
  return url.trim();
}

export default function CatalogPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTheme, setSelectedTheme] = useState<string>("todos");

  useEffect(() => {
    async function fetchCatalog() {
      try {
        const res = await fetch(`${API_URL}/products?type=CATALOGO`);
        if (res.ok) {
          const data = await res.json();
          const catalogOnly = data.filter(
            (item: any) => item.type === "CATALOGO" && item.isActive,
          );
          setProducts(catalogOnly);
          console.log(products);
        }
      } catch (err) {
        console.error("Erro ao carregar catálogo:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchCatalog();
  }, []);

  const filteredProducts =
    selectedTheme === "todos"
      ? products
      : products.filter(
          (p) => p.theme?.toLowerCase() === selectedTheme.toLowerCase(),
        );

  const themes = [
    "todos",
    ...Array.from(new Set(products.map((p) => p.theme).filter(Boolean))),
  ];

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center font-fredoka text-primary">
        Carregando catálogo da Mimozi...
      </div>
    );
  }

  // Exibir Apenas Produtos do Catalogo
  const catalogItems = products.filter((item) => item.type === "CATALOGO");

  return (
    <section
      id="catalogo"
      className="w-full max-w-8xl mx-auto py-12 px-8 md:px-18 font-fredoka"
    >
      <div className="text-center mb-10">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-primary/10 text-primary mb-2">
          <Sparkles size={14} /> Personalizados Exclusivos
        </span>
        <h2 className="text-3xl font-extrabold text-gray-800">
          Catálogo Mimozi Personalizados
        </h2>
        <p className="text-sm text-gray-500 mt-2">
          Escolha sua peça favorita, personalize o tema e feche seu pedido
        </p>
      </div>

      {/* Filtros de Tema */}
      {themes.length > 1 && (
        <div className="flex flex-wrap justify-center gap-2 mb-8 ">
          {themes.map((t, idx) => (
            <button
              key={idx}
              onClick={() => setSelectedTheme(t as string)}
              className={`px-4 py-2 w-32 rounded-full text-xs font-bold transition cursor-pointer uppercase ${
                selectedTheme === t
                  ? "bg-primary text-white shadow-sm"
                  : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
              }`}
            >
              {t === "polaroid_vintage" ? "Polaroid" : t}
            </button>
          ))}
        </div>
      )}

      {/* Grid de Produtos */}
      {filteredProducts.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-gray-200">
          <p className="text-gray-500 text-sm">
            Nenhum produto encontrado nesta categoria no momento.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredProducts.map((prod) => {
            const rawImage =
              prod.media?.find((m) => m.isMain)?.url ||
              prod.media?.[0]?.url ||
              prod.imageUrl;
            const imageSrc = cleanImageUrl(rawImage);

            return (
              <div
                key={prod.id}
                className="bg-secondary/20 rounded-3xl border border-gray-100 overflow-hidden shadow-sm flex flex-col justify-between group hover:shadow-md transition p-4"
              >
                {prod.type === "CATALOGO" && (
                  <div>
                    {/* Imagem do Produto */}
                    <Link
                      href={`/details?id=${prod.slug}&minQty=${prod.minQuantity}&tipo=${prod.theme || "evento"}`}
                      className="block relative h-56 bg-pink-50/50 overflow-hidden"
                    >
                      <img
                        src={imageSrc}
                        alt={prod.title}
                        className="w-full h-full object-contain group-hover:scale-105 transition duration-300"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src =
                            "https://images.unsplash.com/photo-1513151233558-d860c5398176?w=800";
                        }}
                      />
                      {prod.badge && (
                        <span className="absolute top-3 left-3 px-3 py-1 bg-primary text-white rounded-full text-[11px] font-bold shadow-sm">
                          {prod.badge}
                        </span>
                      )}
                    </Link>

                    {/* Informações do Produto */}
                    <div className="p-5">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[11px] text-primary font-bold uppercase tracking-wider">
                          {prod.theme === "polaroid_vintage"
                            ? `Polaroid Vintage`
                            : prod.theme || "Personalizado"}
                        </span>
                        {prod.format && (
                          <span className="text-[11px] text-gray-400 font-medium">
                            {prod.format}
                          </span>
                        )}
                      </div>

                      <Link
                        href={`/details?id=${prod.slug}&minQty=${prod.minQuantity}&tipo=${prod.theme || "evento"}`}
                      >
                        <h3 className="font-bold text-gray-800 text-base leading-snug hover:text-primary transition-colors">
                          {prod.title}
                        </h3>
                      </Link>

                      {prod.subtitle && (
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                          {prod.subtitle}
                        </p>
                      )}

                      <div className="mt-4 pt-3 border-t border-gray-100 flex items-baseline justify-between">
                        <div>
                          <span className="text-[10px] text-gray-400 block uppercase font-bold">
                            A partir de
                          </span>
                          <span className="text-lg font-extrabold text-gray-900">
                            R${" "}
                            {Number(prod.basePrice)
                              .toFixed(2)
                              .replace(".", ",")}
                          </span>
                        </div>
                        <span className="text-xs text-gray-500 font-semibold bg-gray-100 px-2.5 py-1 rounded-full">
                          Mín: {prod.minQuantity} un.
                        </span>
                      </div>
                    </div>
                  </div>
                )}
                {/* Botão de Ação direcionando para IdeaDetails */}
                <div className="p-5 pt-0 group">
                  <Link
                    href={`/details?id=${prod.slug}&minQty=${prod.minQuantity}&tipo=${prod.theme || "evento"}&format=${prod.format}`}
                    className={`w-full flex items-center justify-center h-11 md:w-auto md:px-5 md:h-auto py-3 rounded-full transition-all duration-200 text-sm bg-primary text-white hover:bg-primary/90 "
                    }`}
                  >
                    <span className="font-fredoka">Personalizar e Pedir</span>
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

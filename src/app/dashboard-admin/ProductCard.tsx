"use client";

import React, { useState } from "react";
import { Pencil, Trash2, Power, Package } from "lucide-react";
import { Product, getSortedMediaUrls } from "../../types/type";

interface ProductCardProps {
  product: Product;
  busy?: boolean;
  onToggleActive: (product: Product) => Promise<void> | void;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
  onQuickStockUpdate?: (id: string, newStock: number) => Promise<void> | void;
}

export function ProductCard({
  product,
  busy = false,
  onToggleActive,
  onEdit,
  onDelete,
  onQuickStockUpdate,
}: ProductCardProps) {
  const [stockDraft, setStockDraft] = useState(String(product.stock ?? 0));

  const sortedUrls = getSortedMediaUrls(product);
  const coverUrl = sortedUrls[0] || "";

  const mediaStockBadges = Array.isArray((product as any).media)
    ? (product as any).media
        .filter((m: any) => m?.stock !== null && m?.stock !== undefined)
        .map((m: any, idx: number) => ({
          label:
            m.description ||
            (idx === 0
              ? "Quadrado"
              : idx === 1
                ? "Redondo"
                : idx === 2
                  ? "Conjunto"
                  : `Foto ${idx + 1}`),
          stock: Number(m.stock),
        }))
    : [];

  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs flex flex-col justify-between">
      <div>
        <div className="relative h-44 bg-gray-100">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={product.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
              Sem imagem
            </div>
          )}

          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/95 text-[#d94eb8] shadow-2xs">
              {product.theme === "MATERIA_PRIMA" ? "INSUMO" : product.type}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                product.isActive
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-gray-100 text-gray-600"
              }`}
            >
              {product.isActive ? "Ativo" : "Inativo"}
            </span>
          </div>
        </div>

        <div className="p-4 space-y-2">
          <h3 className="font-bold text-gray-800 line-clamp-1">
            {product.title}
          </h3>
          {product.subtitle && (
            <p className="text-xs text-gray-500 line-clamp-1">
              {product.subtitle}
            </p>
          )}

          <div className="flex items-center justify-between pt-1">
            <span className="text-base font-extrabold text-[#d94eb8]">
              R${" "}
              {Number(product.basePrice || 0)
                .toFixed(2)
                .replace(".", ",")}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-600 bg-gray-100 px-2.5 py-1 rounded-full">
              <Package size={13} /> Estoque: {product.stock ?? 0}
            </span>
          </div>

          {mediaStockBadges.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {mediaStockBadges.map(
                (b: { label: string; stock: number }, i: number) => (
                  <span
                    key={i}
                    className="text-[11px] px-2 py-0.5 rounded-md bg-pink-50 text-[#d94eb8] font-semibold"
                  >
                    {b.label}: {b.stock}
                  </span>
                ),
              )}
            </div>
          )}

          {onQuickStockUpdate && (
            <div className="flex items-center gap-2 pt-2">
              <input
                type="number"
                min={0}
                value={stockDraft}
                onChange={(e) => setStockDraft(e.target.value)}
                className="w-24 px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onQuickStockUpdate(product.id, Number(stockDraft))
                }
                className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 cursor-pointer disabled:opacity-50"
              >
                Atualizar
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => onToggleActive(product)}
          className="px-2.5 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-100 text-xs font-bold text-gray-700 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
        >
          <Power size={13} />
          <span>{product.isActive ? "Pausar" : "Ativar"}</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => onEdit(product)}
            className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
          >
            <Pencil size={13} />
            <span>Editar</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => onDelete(product)}
            className="px-2.5 py-1.5 rounded-xl bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
          >
            <Trash2 size={13} />
            <span>Excluir</span>
          </button>
        </div>
      </div>
    </div>
  );
}

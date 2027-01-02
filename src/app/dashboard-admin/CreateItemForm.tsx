"use client";

import React, { useState } from "react";
import { Plus, Sparkles } from "lucide-react";
import { DeliveryOptions } from "@/src/types/type";

interface MediaDraft {
  url: string;
  description: string;
  stock: number | null;
}

interface CreateItemFormProps {
  loading: boolean;
  error: string;
  onSubmit: (payload: Record<string, unknown>) => Promise<void> | void;
  onCancel: () => void;
}

function cleanMediaUrl(raw?: string): string {
  if (!raw) return "";
  return raw.trim().replace(/^\/+(https?:\/\/)/i, "$1");
}

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function CreateItemForm({
  loading,
  error,
  onSubmit,
  onCancel,
}: CreateItemFormProps) {
  const [category, setCategory] = useState<"PRODUTO" | "CAMPANHA" | "INSUMO">(
    "PRODUTO",
  );
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [theme, setTheme] = useState("");
  const [format, setFormat] = useState("");
  const [badge, setBadge] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [stock, setStock] = useState("100");
  const [minQuantity, setMinQuantity] = useState("1");
  const [requiresDeposit, setRequiresDeposit] = useState(false);
  const [acceptsPix, setAcceptsPix] = useState(true);
  const [acceptsCard, setAcceptsCard] = useState(false);
  const [maxInstallments, setMaxInstallments] = useState("");
  const [installmentNote, setInstallmentNote] = useState("");
  const [deliveryOptions, setDeliveryOptions] = useState<DeliveryOptions[]>([
    "Retirada",
  ]);

  const [newMediaUrl, setNewMediaUrl] = useState("");
  const [mediaList, setMediaList] = useState<MediaDraft[]>([]);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);

  function handleTitleChange(value: string) {
    setTitle(value);
    setSlug(toSlug(value));
  }

  function formatDeliveryNote(
    selected: DeliveryOptions[],
  ): DeliveryOptions | null {
    if (selected.includes("Retirada") && selected.includes("Entrega")) {
      return "Retirada ou Entrega";
    }
    if (selected.includes("Retirada")) return "Retirada";
    if (selected.includes("Entrega")) return "Entrega";
    return null;
  }

  function getDefaultMediaDescription(index: number): string {
    if (category !== "PRODUTO") return "";
    if (index === 0) return "Quadrado";
    if (index === 1) return "Redondo";
    if (index === 2) return "Conjunto";
    return "";
  }

  function handleAddMedia() {
    const cleaned = cleanMediaUrl(newMediaUrl);
    if (!cleaned) return;
    const idx = mediaList.length;

    setMediaList((prev) => [
      ...prev,
      {
        url: cleaned,
        description: getDefaultMediaDescription(idx),
        stock: null,
      },
    ]);
    setNewMediaUrl("");
    setActiveMediaIndex(idx);
  }

  function handleUpdateMedia(index: number, patch: Partial<MediaDraft>) {
    setMediaList((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
    );
  }

  function handleRemoveMedia(index: number) {
    setMediaList((prev) => prev.filter((_, idx) => idx !== index));
    setActiveMediaIndex(0);
  }

  function toggleDeliveryOption(option: DeliveryOptions) {
    setDeliveryOptions((prev) =>
      prev.includes(option)
        ? prev.filter((item) => item !== option)
        : [...prev, option],
    );
  }

  async function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const pendingUrl = cleanMediaUrl(newMediaUrl);
    const allMedia: MediaDraft[] = pendingUrl
      ? [
          ...mediaList,
          {
            url: pendingUrl,
            description: getDefaultMediaDescription(mediaList.length),
            stock: null,
          },
        ]
      : mediaList;

    const validMedia = allMedia
      .map((m) => ({
        url: cleanMediaUrl(m.url),
        description: m.description?.trim() || null,
        stock:
          m.stock !== null && m.stock !== undefined && String(m.stock) !== ""
            ? Math.max(0, Number(m.stock))
            : null,
      }))
      .filter((m) => m.url.length > 0);

    const mappedType = category === "CAMPANHA" ? "PROMOCAO" : "CATALOGO";
    const mappedTheme =
      category === "INSUMO" ? "MATERIA_PRIMA" : theme.trim() || null;
    const images = validMedia.map((m) => m.url);

    const payload: Record<string, unknown> = {
      title: title.trim(),
      subtitle: subtitle.trim() || null,
      slug: toSlug(slug || title) || `item-${Date.now()}`,
      description: description.trim() || null,
      type: mappedType,
      theme: mappedTheme,
      format: category === "PRODUTO" ? format.trim() || null : null,
      badge: badge.trim() || null,
      basePrice: Number(basePrice) || 0,
      stock: Math.max(0, Number(stock) || 0),
      minQuantity: Math.max(1, Number(minQuantity) || 1),
      requiresDeposit,
      acceptsPix,
      acceptsCard,
      maxInstallments:
        acceptsCard && maxInstallments ? Number(maxInstallments) : null,
      installmentNote:
        acceptsCard && installmentNote.trim() ? installmentNote.trim() : null,
      deliveryNote: formatDeliveryNote(deliveryOptions),
      media: validMedia.map((m, idx) => ({
        url: m.url,
        isMain: idx === 0,
        sortOrder: idx,
        description: m.description,
        stock: m.stock,
      })),
      ...(images.length > 0 && { imageUrl: images[0], images }),
    };

    await onSubmit(payload);
  }

  const activeMedia = mediaList[activeMediaIndex] || null;
  const generalStock = Math.max(0, Number(stock) || 0);
  const suggestedStock = generalStock;

  return (
    <form
      onSubmit={handleFormSubmit}
      className="bg-white p-6 rounded-2xl border border-gray-200 max-w-3xl space-y-5"
    >
      <div className="flex items-center justify-between gap-3 font-fredoka">
        <h2 className="text-xl font-bold text-gray-800">Cadastrar Novo Item</h2>
        <select
          value={category}
          onChange={(e) =>
            setCategory(e.target.value as "PRODUTO" | "CAMPANHA" | "INSUMO")
          }
          className="px-3 py-2 border border-gray-300 rounded-xl text-xs font-bold bg-white"
        >
          <option value="PRODUTO">Catálogo (Produto)</option>
          <option value="CAMPANHA">Campanha (Promoção)</option>
          <option value="INSUMO">Insumo / Matéria-Prima</option>
        </select>
      </div>

      {error && (
        <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
            Título *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
            Slug
          </label>
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(toSlug(e.target.value))}
            className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
            Subtítulo
          </label>
          <input
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
            Categoria
          </label>
          <input
            type="text"
            disabled={category === "INSUMO"}
            value={category === "INSUMO" ? "MATERIA_PRIMA" : theme}
            onChange={(e) => setTheme(e.target.value)}
            className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm disabled:bg-gray-100"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
            Selo / Badge
          </label>
          <input
            type="text"
            value={badge}
            onChange={(e) => setBadge(e.target.value)}
            placeholder="Ex: Novidade, Inauguração..."
            className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm"
          />
        </div>

        {category === "PRODUTO" && (
          <div>
            <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
              Formato
            </label>
            <input
              type="text"
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              placeholder="Ex: Imã 5x5cm"
              className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm"
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
            Preço (R$) *
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            required
            value={basePrice}
            onChange={(e) => setBasePrice(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
            Estoque Geral *
          </label>
          <input
            type="number"
            min={0}
            required
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
            Qtd. Mín. *
          </label>
          <input
            type="number"
            min={1}
            required
            value={minQuantity}
            onChange={(e) => setMinQuantity(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
          Descrição
        </label>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm"
        />
      </div>

      {/* Mídias + Estoque opcional */}
      <div className="space-y-2">
        <label className="block text-xs font-bold uppercase text-gray-600">
          Fotos & Estoque Individual (opcional)
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={newMediaUrl}
            onChange={(e) => setNewMediaUrl(e.target.value)}
            placeholder="/images/... ou https://..."
            className="flex-1 px-3.5 py-2 border border-gray-300 rounded-xl text-sm"
          />
          <button
            type="button"
            onClick={handleAddMedia}
            className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus size={14} /> Add
          </button>
        </div>

        {mediaList.map((m, idx) => (
          <div
            key={`${m.url}-${idx}`}
            onClick={() => setActiveMediaIndex(idx)}
            className={`p-2.5 rounded-xl border text-xs space-y-2 cursor-pointer ${
              idx === activeMediaIndex
                ? "border-[#f374d3] bg-pink-50/40"
                : "border-gray-200 bg-gray-50"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-semibold">{m.url}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemoveMedia(idx);
                }}
                className="text-red-600 font-bold cursor-pointer"
              >
                Remover
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={m.description}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) =>
                  handleUpdateMedia(idx, { description: e.target.value })
                }
                placeholder="Legenda (ex: Quadrado)"
                className="px-2.5 py-1.5 border border-gray-200 rounded-lg bg-white"
              />
              <input
                type="number"
                min={0}
                value={m.stock ?? ""}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) =>
                  handleUpdateMedia(idx, {
                    stock:
                      e.target.value === ""
                        ? null
                        : Math.max(0, Number(e.target.value)),
                  })
                }
                placeholder="Estoque desta foto (opcional)"
                className="px-2.5 py-1.5 border border-gray-200 rounded-lg bg-white"
              />
            </div>
          </div>
        ))}

        {activeMedia &&
          (activeMedia.stock === null || activeMedia.stock === undefined) &&
          generalStock > 0 && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-pink-50/60 border border-pink-100 text-xs">
              <span className="inline-flex items-center gap-1.5 text-gray-600">
                <Sparkles size={14} className="text-[#f374d3]" />
                Sugestão para esta foto:
              </span>
              <button
                type="button"
                onClick={() =>
                  handleUpdateMedia(activeMediaIndex, { stock: suggestedStock })
                }
                className="px-2.5 py-1 rounded-lg bg-white border border-pink-200 font-bold text-gray-800 cursor-pointer"
              >
                Usar {suggestedStock} un.
              </button>
            </div>
          )}
      </div>

      {/* Entrega */}
      <div className="flex flex-col gap-2">
        <span className="text-gray-600 font-bold text-xs uppercase">
          Defina o Tipo de Frete Disponível
        </span>

        <div className="flex gap-4 w-full border border-gray-300 rounded-full p-1 md:p-2 text-sm">
          <label className="w-full flex md:flex-col items-center gap-2 cursor-pointer p-2 md:h-20 justify-center rounded-full bg-gray-200">
            <input
              type="checkbox"
              checked={deliveryOptions.includes("Retirada")}
              onChange={() => toggleDeliveryOption("Retirada")}
            />
            <span className="text-sm font-fredoka">Retirada</span>
            <div className="md:flex hidden">
              {deliveryOptions.includes("Retirada") ? (
                <span className="ml-2 text-[8px] tracking-widest">
                  * O cliente é responsável pela retirada do produto
                </span>
              ) : (
                <span className="ml-2 text-[8px] tracking-widest">
                  Retirada de produto pelo cliente no local de produção.
                </span>
              )}
            </div>
          </label>

          <label className="w-full flex md:flex-col items-center gap-2 cursor-pointer p-2 md:h-20 justify-center rounded-full bg-gray-200">
            <input
              type="checkbox"
              checked={deliveryOptions.includes("Entrega")}
              onChange={() => toggleDeliveryOption("Entrega")}
            />
            <span className="text-sm font-fredoka">Entrega</span>
            <div className="md:flex hidden">
              {deliveryOptions.includes("Entrega") ? (
                <span className="ml-2 text-[8px] tracking-widest">
                  * Você definirá o envio com acréscimo de taxa de entrega
                </span>
              ) : (
                <span className="ml-2 text-[8px] tracking-widest">
                  Entrega ao cliente mediante taxa de entrega, a combinar.
                </span>
              )}{" "}
            </div>
          </label>
        </div>
      </div>

      {/* Pagamento */}
      <div className="flex flex-col gap-1">
        <span className="text-gray-600 font-bold text-xs uppercase">
          Elabore As Formas de Pagamento Disponíveis
        </span>
        <div className="flex flex-wrap gap-5 text-sm border border-gray-300 rounded-full p-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptsPix}
              onChange={(e) => setAcceptsPix(e.target.checked)}
            />
            <span>Aceita Pix</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptsCard}
              onChange={(e) => setAcceptsCard(e.target.checked)}
            />
            <span>Aceita Cartão</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={requiresDeposit}
              onChange={(e) => setRequiresDeposit(e.target.checked)}
            />
            <span>Sinal de 50%</span>
          </label>
        </div>
        {acceptsCard && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <input
              type="number"
              min={1}
              max={24}
              value={maxInstallments}
              onChange={(e) => setMaxInstallments(e.target.value)}
              placeholder="Máx. parcelas (ex: 3)"
              className="px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white"
            />
            <input
              type="text"
              value={installmentNote}
              onChange={(e) => setInstallmentNote(e.target.value)}
              placeholder="Obs. parcelamento"
              className="px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white"
            />
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-sm font-bold text-gray-600 cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-[#f374d3] hover:bg-[#e05bc0] text-sm font-bold text-white cursor-pointer disabled:opacity-50"
        >
          {loading ? "Salvando..." : "Salvar Item"}
        </button>
      </div>
    </form>
  );
  3;
}

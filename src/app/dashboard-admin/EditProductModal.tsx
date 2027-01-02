"use client";

import React, { useState, useEffect } from "react";
import { X, Check, Trash2, Plus, Sparkles } from "lucide-react";
import { DeliveryOptions, Product, getSortedMediaUrls } from "../../types/type";

export interface EditableMediaItem {
  id?: string;
  url: string;
  isMain?: boolean;
  sortOrder?: number;
  description?: string | null;
  stock?: number | null;
}

interface EditProductModalProps {
  product: Product | null;
  saving: boolean;
  onClose: () => void;
  onSave: (id: string, payload: Record<string, unknown>) => Promise<void>;
  onDelete: (product: Product) => void;
}

function cleanMediaUrl(raw?: string | null): string {
  if (!raw) return "";
  return raw.trim().replace(/^\/+(https?:\/\/)/i, "$1");
}

export function EditProductModal({
  product,
  saving,
  onClose,
  onSave,
  onDelete,
}: EditProductModalProps) {
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<"CATALOGO" | "PROMOCAO">("CATALOGO");
  const [theme, setTheme] = useState("");
  const [format, setFormat] = useState("");
  const [badge, setBadge] = useState("");
  const [basePrice, setBasePrice] = useState("0");
  const [stock, setStock] = useState("0");
  const [minQuantity, setMinQuantity] = useState("1");
  const [isActive, setIsActive] = useState(true);
  const [requiresDeposit, setRequiresDeposit] = useState(false);
  const [acceptsPix, setAcceptsPix] = useState(true);
  const [acceptsCard, setAcceptsCard] = useState(false);
  const [maxInstallments, setMaxInstallments] = useState("");
  const [installmentNote, setInstallmentNote] = useState("");
  const [deliveryOptions, setDeliveryOptions] = useState<DeliveryOptions[]>([
    "Retirada",
  ]);
  const [mediaItems, setMediaItems] = useState<EditableMediaItem[]>([]);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [submitError, setSubmitError] = useState("");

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

  useEffect(() => {
    if (!product) return;

    const rawMedia = Array.isArray((product as any).media)
      ? [...(product as any).media]
          .sort((a: any, b: any) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
          .map((m: any, idx: number) => ({
            id: m.id,
            url: cleanMediaUrl(m.url),
            isMain: Boolean(m.isMain ?? idx === 0),
            sortOrder: m.sortOrder ?? idx,
            description: m.description ?? null,
            stock:
              m.stock !== undefined && m.stock !== null && m.stock !== ""
                ? Number(m.stock)
                : null,
          }))
          .filter((m: EditableMediaItem) => m.url.length > 0)
      : [];

    const fallbackUrls =
      rawMedia.length > 0
        ? rawMedia
        : getSortedMediaUrls(product).map((url, idx) => ({
            url: cleanMediaUrl(url),
            isMain: idx === 0,
            sortOrder: idx,
            description: null,
            stock: null,
          }));

    setTitle(product.title || "");
    setSubtitle(product.subtitle || "");
    setDescription(product.description || "");
    setType(product.type || "CATALOGO");
    setTheme(product.theme || "");
    setFormat(product.format || "");
    setBadge(product.badge || "");
    setBasePrice(String(Number(product.basePrice) || 0));
    setStock(String(product.stock ?? 0));
    setMinQuantity(String(product.minQuantity ?? 1));
    setIsActive(Boolean(product.isActive));
    setRequiresDeposit(Boolean(product.requiresDeposit));
    setAcceptsPix(product.acceptsPix ?? true);
    setAcceptsCard(product.acceptsCard ?? false);
    setMaxInstallments(
      product.maxInstallments ? String(product.maxInstallments) : "",
    );
    setInstallmentNote(product.installmentNote || "");
    setDeliveryOptions(product.deliveryNote ?? ["Retirada"]);
    setMediaItems(fallbackUrls);
    setNewImageUrl("");
    setActiveMediaIndex(0);
    setSubmitError("");
  }, [product]);

  if (!product) return null;

  function handleAddImage() {
    const cleaned = cleanMediaUrl(newImageUrl);
    if (!cleaned) return;
    if (mediaItems.some((m) => m.url === cleaned)) {
      setNewImageUrl("");
      return;
    }
    const nextIdx = mediaItems.length;
    const defaultLabel =
      nextIdx === 0 ? "Quadrado" : nextIdx === 1 ? "Redondo" : "Conjunto";

    setMediaItems((prev) => [
      ...prev,
      {
        url: cleaned,
        isMain: prev.length === 0,
        sortOrder: nextIdx,
        description: defaultLabel,
        stock: null,
      },
    ]);
    setNewImageUrl("");
    setActiveMediaIndex(nextIdx);
  }

  function handleUpdateMedia(index: number, patch: Partial<EditableMediaItem>) {
    setMediaItems((prev) =>
      prev.map((item, idx) => {
        if (patch.isMain && idx !== index) {
          return { ...item, isMain: false };
        }
        return idx === index ? { ...item, ...patch } : item;
      }),
    );
  }

  function handleRemoveImage(idx: number) {
    setMediaItems((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((item, newIdx) => ({
          ...item,
          sortOrder: newIdx,
          isMain: newIdx === 0 ? true : item.isMain,
        })),
    );
    setActiveMediaIndex(0);
  }

  async function handleSubmit(e: React.ChangeEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!product) return;

    setSubmitError("");

    const pendingUrl = cleanMediaUrl(newImageUrl);
    const baseList: EditableMediaItem[] = pendingUrl
      ? [
          ...mediaItems,
          {
            url: pendingUrl,
            isMain: mediaItems.length === 0,
            sortOrder: mediaItems.length,
            description:
              mediaItems.length === 0
                ? "Quadrado"
                : mediaItems.length === 1
                  ? "Redondo"
                  : "Conjunto",
            stock: null,
          },
        ]
      : mediaItems;

    const normalizedMedia = baseList
      .map((m, idx) => ({
        ...(m.id ? { id: m.id } : {}),
        url: cleanMediaUrl(m.url),
        isMain: Boolean(m.isMain ?? idx === 0),
        sortOrder: idx,
        description: m.description?.trim() || null,
        stock:
          m.stock !== null && m.stock !== undefined && String(m.stock) !== ""
            ? Math.max(0, Number(m.stock))
            : null,
      }))
      .filter((m) => m.url.length > 0);

    if (pendingUrl) {
      setMediaItems(normalizedMedia);
      setNewImageUrl("");
    }

    const finalImages = normalizedMedia.map((m) => m.url);

    const payload: Record<string, unknown> = {
      title: title.trim(),
      subtitle: subtitle.trim() || null,
      description: description.trim() || null,
      type,
      theme: theme.trim() || null,
      format: format.trim() || null,
      badge: badge.trim() || null,
      basePrice: Number(basePrice) || 0,
      stock: Math.max(0, Number(stock) || 0),
      minQuantity: Math.max(1, Number(minQuantity) || 1),
      isActive,
      requiresDeposit,
      acceptsPix,
      acceptsCard,
      maxInstallments:
        acceptsCard && maxInstallments ? Number(maxInstallments) : null,
      installmentNote:
        acceptsCard && installmentNote.trim() ? installmentNote.trim() : null,
      deliveryNote: formatDeliveryNote(deliveryOptions),
      media: normalizedMedia,
      ...(finalImages.length > 0 && {
        images: finalImages,
        imageUrl: finalImages[0],
      }),
    };

    try {
      await onSave(product.id, payload);
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : "Erro ao salvar alterações.",
      );
    }
  }

  const activeMedia = mediaItems[activeMediaIndex] || null;
  const generalStock = Math.max(0, Number(stock) || 0);
  const suggestedStock =
    activeMediaIndex === 2 ? Math.floor(generalStock / 2) : generalStock;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white max-w-2xl w-full rounded-3xl shadow-xl border border-gray-100 overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
          <h3 className="text-lg font-bold text-gray-800">
            Editar: {product.title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-200 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {submitError && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">
              {submitError}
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
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
                Tipo
              </label>
              <select
                value={type}
                onChange={(e) =>
                  setType(e.target.value as "CATALOGO" | "PROMOCAO")
                }
                className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm bg-white"
              >
                <option value="CATALOGO">Catálogo</option>
                <option value="PROMOCAO">Promoção</option>
              </select>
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
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
                Formato
              </label>
              <input
                type="text"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
                Selo / Badge
              </label>
              <input
                type="text"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm"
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

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
                Preço (R$) *
              </label>
              <input
                type="number"
                step="0.01"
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

          {/* Galeria + Estoque opcional por foto */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase text-gray-600">
              Imagens da Galeria & Estoque Individual (opcional)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="/images/... ou https://..."
                className="flex-1 px-3.5 py-2 border border-gray-300 rounded-xl text-sm"
              />
              <button
                type="button"
                onClick={handleAddImage}
                className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus size={14} /> Add
              </button>
            </div>

            <div className="space-y-2">
              {mediaItems.map((item, idx) => (
                <div
                  key={`${item.url}-${idx}`}
                  onClick={() => setActiveMediaIndex(idx)}
                  className={`p-2.5 rounded-xl border text-xs space-y-2 cursor-pointer ${
                    idx === activeMediaIndex
                      ? "bg-pink-50/50 border-[#f374d3]"
                      : "bg-gray-50 border-gray-200"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold text-gray-700">
                      {idx === 0 ? "[Principal] " : ""}
                      {item.url}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveImage(idx);
                      }}
                      className="text-red-600 font-bold cursor-pointer shrink-0"
                    >
                      Remover
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={item.description || ""}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) =>
                        handleUpdateMedia(idx, { description: e.target.value })
                      }
                      placeholder="Legenda (ex: Quadrado)"
                      className="px-2.5 py-1.5 border border-gray-200 rounded-lg bg-white text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      value={item.stock ?? ""}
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
                      className="px-2.5 py-1.5 border border-gray-200 rounded-lg bg-white text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>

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
                      handleUpdateMedia(activeMediaIndex, {
                        stock: suggestedStock,
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-white border border-pink-200 font-bold text-gray-800 cursor-pointer"
                  >
                    Usar {suggestedStock} un.
                  </button>
                </div>
              )}
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-gray-600 font-bold text-xs uppercase">
              Defina o Tipo de Frete Disponível
            </span>

            <div className="flex gap-2 w-full border border-gray-300 rounded-full p-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={deliveryOptions.includes("Retirada")}
                  onChange={(e) =>
                    setDeliveryOptions((prev) =>
                      e.target.checked
                        ? [...prev, "Retirada"]
                        : prev.filter((option) => option !== "Retirada"),
                    )
                  }
                />
                <span>Retirada</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={deliveryOptions.includes("Entrega")}
                  onChange={(e) =>
                    setDeliveryOptions((prev) =>
                      e.target.checked
                        ? [...prev, "Entrega"]
                        : prev.filter((option) => option !== "Entrega"),
                    )
                  }
                />
                <span className="">Entrega</span>
              </label>
            </div>
          </div>

          {/* Pagamento & Parcelamento */}
          <div className="p-4 bg-pink-50/50 rounded-2xl border border-pink-100 space-y-3">
            <p className="text-xs font-bold uppercase text-gray-700">
              Pagamento & Parcelamento
            </p>
            <div className="flex flex-wrap gap-5 text-sm">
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

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>Ativo na loja</span>
              </label>
            </div>

            {acceptsCard && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Máx. Parcelas
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={maxInstallments}
                    onChange={(e) => setMaxInstallments(e.target.value)}
                    placeholder="Ex: 3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Observação de Parcelamento
                  </label>
                  <input
                    type="text"
                    value={installmentNote}
                    onChange={(e) => setInstallmentNote(e.target.value)}
                    placeholder="Ex: Em até 3x sem juros"
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => onDelete(product)}
              className="px-4 py-2.5 rounded-xl text-sm font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Trash2 size={15} />
              <span>Remover</span>
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-sm font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-[#f374d3] hover:bg-[#e05bc0] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Check size={15} />
                <span>{saving ? "Salvando..." : "Salvar"}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

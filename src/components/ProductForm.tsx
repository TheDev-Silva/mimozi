"use client";

import { useState } from "react";

interface ProductFormProps {
  token: string;
  apiUrl: string; // Ex: process.env.NEXT_PUBLIC_API_URL
  onSuccess: () => void;
}

export function ProductForm({ token, apiUrl, onSuccess }: ProductFormProps) {
  const [loading, setLoading] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");

  // Campos Obrigatórios
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [type, setType] = useState<"CATALOGO" | "PROMOCAO">("CATALOGO");
  const [basePrice, setBasePrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  // Campos Opcionais
  const [subtitle, setSubtitle] = useState("");
  const [theme, setTheme] = useState("");
  const [format, setFormat] = useState("");
  const [badge, setBadge] = useState("");
  const [minQuantity, setMinQuantity] = useState("1");
  const [stock, setStock] = useState("100");
  const [requiresDeposit, setRequiresDeposit] = useState(false);
  const [deliveryNote, setDeliveryNote] = useState("");
  const [highlightColor, setHighlightColor] = useState("#f374d3");

  // Lista dinâmica de benefícios
  const [benefitInput, setBenefitInput] = useState("");
  const [benefits, setBenefits] = useState<string[]>([]);

  // Gera slug automaticamente ao digitar o título
  function handleTitleChange(value: string) {
    setTitle(value);
    const generatedSlug = value
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // Remove acentos
      .replace(/[^a-z0-9\s-]/g, "") // Remove caracteres especiais
      .trim()
      .replace(/\s+/g, "-");
    setSlug(generatedSlug);
  }

  function handleAddBenefit() {
    if (!benefitInput.trim()) return;
    setBenefits([...benefits, benefitInput.trim()]);
    setBenefitInput("");
  }

  function handleRemoveBenefit(index: number) {
    setBenefits(benefits.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      const payload = {
        title: title.trim(),
        slug: slug.trim(),
        type,
        basePrice: Number(basePrice),
        imageUrl: imageUrl.trim(),
        minQuantity: Number(minQuantity) || 1,
        stock: Number(stock) || 0,
        requiresDeposit,
        benefits,
        ...(subtitle.trim() && { subtitle: subtitle.trim() }),
        ...(theme.trim() && { theme: theme.trim() }),
        ...(format.trim() && { format: format.trim() }),
        ...(badge.trim() && { badge: badge.trim() }),
        ...(deliveryNote.trim() && { deliveryNote: deliveryNote.trim() }),
        ...(highlightColor && { highlightColor }),
      };

      const res = await fetch(`${apiUrl}/admin/products`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Erro ao cadastrar produto.");
      }

      // Limpa o formulário após sucesso
      setTitle("");
      setSlug("");
      setBasePrice("");
      setImageUrl("");
      setSubtitle("");
      setTheme("");
      setFormat("");
      setBadge("");
      setBenefits([]);
      onSuccess();
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 bg-white p-6 rounded-2xl shadow-sm border border-pink-100"
    >
      <h2 className="text-xl font-bold text-gray-800">
        Novo Produto / Campanha
      </h2>

      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
          {errorMsg}
        </div>
      )}

      {/* BLOCO 1: INFORMAÇÕES PRINCIPAIS (OBRIGATÓRIAS) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Título do Produto *
          </label>
          <input
            type="text"
            required
            minLength={3}
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Ex: Caixa Milk Luxo"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-pink-400"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Slug (URL amigável) *
          </label>
          <input
            type="text"
            required
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="caixa-milk-luxo"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 focus:outline-none focus:border-pink-400"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Categoria / Vitrine *
          </label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as "CATALOGO" | "PROMOCAO")}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-pink-400"
          >
            <option value="CATALOGO">Catálogo Fixo</option>
            <option value="PROMOCAO">Promoção / Campanha Sazonal</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Preço Unitário Base (R$) *
          </label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            required
            value={basePrice}
            onChange={(e) => setBasePrice(e.target.value)}
            placeholder="12.90"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-pink-400"
          />
        </div>
      </div>

      {/* BLOCO 2: IMAGEM PRINCIPAL COM PREVIEW */}
      <div className="p-4 bg-pink-50/40 rounded-xl border border-pink-100 flex flex-col md:flex-row gap-4 items-center">
        <div className="flex-1 w-full">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            URL da Imagem Principal *
          </label>
          <input
            type="url"
            required
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-pink-400"
          />
          <p className="text-xs text-gray-500 mt-1">
            Cole o link direto da imagem hospedada.
          </p>
        </div>

        {/* Miniatura de Preview */}
        <div className="w-24 h-24 rounded-lg border border-gray-200 bg-white flex items-center justify-center overflow-hidden shrink-0">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt="Preview"
              className="w-full h-full object-cover"
              onError={(e) => (e.currentTarget.style.display = "none")}
            />
          ) : (
            <span className="text-xs text-gray-400 text-center px-2">
              Sem foto
            </span>
          )}
        </div>
      </div>

      {/* BLOCO 3: DETALHES OPCIONAIS E ESTOQUE */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Subtítulo
          </label>
          <input
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Ex: Tema Bosque Encantado"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Tema (Filtro)
          </label>
          <input
            type="text"
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            placeholder="Ex: Infantil, Casamento, Páscoa"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Formato / Modelo
          </label>
          <input
            type="text"
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            placeholder="Ex: Caixa Milk 3D"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Etiqueta (Badge)
          </label>
          <input
            type="text"
            value={badge}
            onChange={(e) => setBadge(e.target.value)}
            placeholder="Ex: Mais Vendido"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Qtd. Mínima
          </label>
          <input
            type="number"
            min="1"
            value={minQuantity}
            onChange={(e) => setMinQuantity(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Estoque Inicial
          </label>
          <input
            type="number"
            min="0"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
          />
        </div>
      </div>

      {/* BLOCO 4: PRAZO, COR E SINAL */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Nota de Prazo / Entrega
          </label>
          <input
            type="text"
            value={deliveryNote}
            onChange={(e) => setDeliveryNote(e.target.value)}
            placeholder="Ex: Produção em até 7 dias úteis após aprovação da arte"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
          />
        </div>

        <div className="flex items-center gap-4 pt-5">
          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={requiresDeposit}
              onChange={(e) => setRequiresDeposit(e.target.checked)}
              className="w-4 h-4 accent-pink-500"
            />
            Exige sinal (50%)
          </label>

          <input
            type="color"
            value={highlightColor}
            onChange={(e) => setHighlightColor(e.target.value)}
            title="Cor de destaque do card"
            className="w-8 h-8 rounded cursor-pointer border-0"
          />
        </div>
      </div>

      {/* BLOCO 5: LISTA DE BENEFÍCIOS / ESPECIFICAÇÕES */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Especificações / Benefícios inclusos
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={benefitInput}
            onChange={(e) => setBenefitInput(e.target.value)}
            onKeyDown={(e) =>
              e.key === "Enter" && (e.preventDefault(), handleAddBenefit())
            }
            placeholder="Ex: Papel fotográfico 230g"
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
          />
          <button
            type="button"
            onClick={handleAddBenefit}
            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg text-sm"
          >
            + Adicionar
          </button>
        </div>

        {benefits.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {benefits.map((item, idx) => (
              <li
                key={idx}
                className="inline-flex items-center gap-2 px-3 py-1 bg-pink-50 text-pink-700 rounded-full text-xs font-medium"
              >
                {item}
                <button
                  type="button"
                  onClick={() => handleRemoveBenefit(idx)}
                  className="text-pink-400 hover:text-pink-700 font-bold"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 bg-[#f374d3] hover:bg-[#e05bc0] text-white font-bold rounded-xl transition disabled:opacity-50"
      >
        {loading ? "Salvando produto..." : "Cadastrar Produto no Catálogo"}
      </button>
    </form>
  );
}

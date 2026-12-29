"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { MenuSection, Product } from "../../types/type";
import {
  adminLogin,
  fetchAdminProducts,
  createAdminProduct,
  updateAdminProduct,
  deleteAdminProduct,
} from "../../types/api";
import { ProductCard } from "./ProductCard";
import { EditProductModal } from "./EditProductModal";
import { CreateItemForm } from "./CreateItemForm";
import { ConfirmDeleteModal } from "./ConfirmDeleteModal";
import {
  Pencil,
  Trash2,
  Power,
  Minus,
  Plus,
  LucideBoxes,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";

export default function AdminDashboardPage() {
  const [token, setToken] = useState<string | null>(null);
  const [passwordInput, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loadingLogin, setLoadingLogin] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [activeMenu, setActiveMenu] = useState<MenuSection>("overview");
  const [searchTerm, setSearchTerm] = useState("");

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState("");

  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleLogout = useCallback(() => {
    localStorage.removeItem("mimozi_admin_token");
    setToken(null);
    setProducts([]);
    setEditingProduct(null);
    setProductToDelete(null);
  }, []);

  const loadProducts = useCallback(
    async (authToken: string) => {
      setLoadingProducts(true);
      try {
        const data = await fetchAdminProducts(authToken);
        setProducts(Array.isArray(data) ? data : []);
      } catch (err: unknown) {
        if (err instanceof Error && err.message === "UNAUTHORIZED") {
          handleLogout();
        }
      } finally {
        setLoadingProducts(false);
      }
    },
    [handleLogout],
  );

  useEffect(() => {
    const saved = localStorage.getItem("mimozi_admin_token");
    if (saved) {
      setToken(saved);
      loadProducts(saved);
    }
  }, [loadProducts]);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoginError("");
    setLoadingLogin(true);
    try {
      const jwt = await adminLogin(passwordInput);
      localStorage.setItem("mimozi_admin_token", jwt);
      setToken(jwt);
      await loadProducts(jwt);
    } catch (err: unknown) {
      setLoginError(err instanceof Error ? err.message : "Erro ao autenticar");
    } finally {
      setLoadingLogin(false);
    }
  }

  async function handleToggleActive(product: Product) {
    if (!token) return;
    setBusyId(product.id);
    try {
      const updated = await updateAdminProduct(token, product.id, {
        isActive: !product.isActive,
      });
      setProducts((prev) =>
        prev.map((item) =>
          item.id === product.id ? { ...item, ...updated } : item,
        ),
      );
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "UNAUTHORIZED") {
        handleLogout();
        return;
      }
      alert(err instanceof Error ? err.message : "Erro ao alterar status");
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveEdit(id: string, payload: Record<string, unknown>) {
    if (!token) return;
    setSavingEdit(true);
    try {
      const updated = await updateAdminProduct(token, id, payload);
      setProducts((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...updated } : item)),
      );
      setEditingProduct(null);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "UNAUTHORIZED") {
        handleLogout();
        return;
      }
      throw err;
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleConfirmDelete() {
    if (!token || !productToDelete) return;
    const target = productToDelete;
    setBusyId(target.id);
    setIsDeleting(true);
    try {
      await deleteAdminProduct(token, target.id);
      setProducts((prev) => prev.filter((item) => item.id !== target.id));
      if (editingProduct?.id === target.id) {
        setEditingProduct(null);
      }
      setProductToDelete(null);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "UNAUTHORIZED") {
        handleLogout();
        return;
      }
      alert(err instanceof Error ? err.message : "Erro ao remover item");
    } finally {
      setBusyId(null);
      setIsDeleting(false);
    }
  }

  async function handleCreate(payload: Record<string, unknown>) {
    if (!token) return;
    setFormError("");
    setFormLoading(true);
    try {
      const created = await createAdminProduct(token, payload);
      setProducts((prev) => [...prev, created]);
      if (created.theme === "MATERIA_PRIMA") setActiveMenu("estoque");
      else if (created.type === "PROMOCAO") setActiveMenu("campanhas");
      else setActiveMenu("catalogo");
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "UNAUTHORIZED") {
        handleLogout();
        return;
      }
      setFormError(err instanceof Error ? err.message : "Erro ao cadastrar");
    } finally {
      setFormLoading(false);
    }
  }

  async function handleQuickStockUpdate(id: string, newStock: number) {
    if (!token) return;
    const safeStock = Math.max(0, Number(newStock) || 0);
    setBusyId(id);
    try {
      const updated = await updateAdminProduct(token, id, { stock: safeStock });
      setProducts((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, ...updated, stock: safeStock } : item,
        ),
      );
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "UNAUTHORIZED") {
        handleLogout();
        return;
      }
      alert(err instanceof Error ? err.message : "Erro ao atualizar estoque");
    } finally {
      setBusyId(null);
    }
  }

  const {
    catalogItems,
    campaignItems,
    rawMaterials,
    lowStockAlerts,
    filteredCatalog,
    filteredCampaigns,
    filteredStockItems,
  } = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const matches = (p: Product) =>
      !q ||
      p.title.toLowerCase().includes(q) ||
      (p.theme && p.theme.toLowerCase().includes(q));

    const raw = products.filter((p) => p.theme === "MATERIA_PRIMA");
    const campaigns = products.filter(
      (p) => p.type === "PROMOCAO" && p.theme !== "MATERIA_PRIMA",
    );
    const catalog = products.filter(
      (p) => p.type === "CATALOGO" && p.theme !== "MATERIA_PRIMA",
    );
    const alerts = products.filter((p) => {
      const threshold = Math.max((p.minQuantity || 1) * 2, 20);
      return (p.stock ?? 0) <= threshold;
    });

    return {
      catalogItems: catalog,
      campaignItems: campaigns,
      rawMaterials: raw,
      lowStockAlerts: alerts,
      filteredCatalog: catalog.filter(matches),
      filteredCampaigns: campaigns.filter(matches),
      filteredStockItems: products.filter(matches),
    };
  }, [products, searchTerm]);

  function getStockMetrics(item: Product) {
    const idealMax = Math.max((item.minQuantity || 1) * 5, 100);
    const percentage = Math.min(
      Math.round(((item.stock ?? 0) / idealMax) * 100),
      100,
    );
    const isCritical = percentage <= 20;
    const isWarning = percentage > 20 && percentage <= 45;

    return {
      percentage,
      barColor: isCritical
        ? "bg-red-500"
        : isWarning
          ? "bg-amber-400"
          : "bg-emerald-500",
      statusColor: isCritical
        ? "text-red-600"
        : isWarning
          ? "text-amber-600"
          : "text-emerald-600",
      badgeStyle: isCritical
        ? "bg-red-50 text-red-700 border-red-200"
        : isWarning
          ? "bg-amber-50 text-amber-700 border-amber-200"
          : "bg-emerald-50 text-emerald-700 border-emerald-200",
      statusText: isCritical
        ? "Reposição Urgente"
        : isWarning
          ? "Atenção"
          : "Saudável",
    };
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-[#fdf8fc] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-sm border border-pink-100">
          <div className="text-center mb-6">
            <span className="inline-block px-3 py-1 bg-pink-50 text-[#f374d3] rounded-full text-xs font-semibold mb-2">
              GESTÃO & CATÁLOGO
            </span>
            <h1 className="text-2xl font-bold text-gray-800">
              Mimozi Personalizados
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Acesso restrito à administração
            </p>
          </div>

          {loginError && (
            <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm text-center border border-red-100">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Senha de Acesso
              </label>
              <input
                type="password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-[#f374d3]"
              />
            </div>
            <button
              type="submit"
              disabled={loadingLogin}
              className="w-full py-3 bg-[#f374d3] hover:bg-[#e05bc0] text-white font-bold rounded-xl transition shadow-sm cursor-pointer"
            >
              {loadingLogin ? "Validando..." : "Acessar Sistema"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row font-fredoka">
      {/* BARRA LATERAL */}
      <aside className="w-full md:w-64 bg-white border-r border-gray-200 flex flex-col justify-between shrink-0">
        <div>
          <div className="p-6 border-b border-gray-100">
            <h1 className="text-xl font-fredoka font-bold text-gray-800 tracking-tight flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#f374d3] font-fredoka" />
              Mimozi
              <span className="font-normal text-gray-400 text-sm font-fredoka">
                ERP
              </span>
            </h1>
          </div>

          <nav className="p-4 space-y-1.5">
            <button
              type="button"
              onClick={() => setActiveMenu("overview")}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                activeMenu === "overview"
                  ? "bg-pink-50 text-[#d94eb8] font-semibold"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <span>📊 Visão Geral</span>
              {lowStockAlerts.length > 0 && (
                <span className="px-2 py-0.5 text-xs bg-red-500 text-white rounded-full font-bold">
                  {lowStockAlerts.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveMenu("catalogo")}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                activeMenu === "catalogo"
                  ? "bg-pink-50 text-[#d94eb8] font-semibold"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <span>🛍️ Catálogo Amplo</span>
              <span className="text-xs text-gray-400">
                {catalogItems.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMenu("campanhas")}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                activeMenu === "campanhas"
                  ? "bg-pink-50 text-[#d94eb8] font-semibold"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <span>🎉 Campanhas & Eventos</span>
              <span className="text-xs text-gray-400">
                {campaignItems.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMenu("estoque")}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                activeMenu === "estoque"
                  ? "bg-pink-50 text-[#d94eb8] font-semibold"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <span>📦 Estoque & Insumos</span>
              {lowStockAlerts.length > 0 && (
                <span className="w-2 h-2 rounded-full bg-red-500" />
              )}
            </button>
            <Link
              href={"/dashboard-admin/pedidos"}
              onClick={() => setActiveMenu("pedidos")}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition cursor-pointer
                 bg-primary text-white font-semibold hover:bg-primary/80 hover:text-white
              }`}
            >
              <span>📝 Pedidos</span>

              <ArrowRight size={16} className="text-white" />
            </Link>
            <Link
              href={"/dashboard-admin/clientes"}
              onClick={() => setActiveMenu("clientes")}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition cursor-pointer
                 bg-primary text-white font-semibold hover:bg-primary/80 hover:text-white
              }`}
            >
              <span>🤝 Clientes</span>
              <ArrowRight size={16} className="text-white" />
            </Link>
            <Link
              href={"/dashboard-admin/finance"}
              onClick={() => setActiveMenu("clientes")}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition cursor-pointer
                 bg-primary text-white font-semibold hover:bg-primary/80 hover:text-white
              }`}
            >
              <span>💵 Financeiro</span>
              <ArrowRight size={16} className="text-white" />
            </Link>

            <div className="pt-4 mt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setActiveMenu("novo")}
                className="w-full py-2.5 px-4 bg-primary hover:bg-primary/80 text-white font-semibold rounded-xl text-sm transition shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>+ Cadastrar Item</span>
              </button>
            </div>
          </nav>
        </div>

        <div className="p-4 border-t border-gray-100">
          <button
            type="button"
            onClick={handleLogout}
            className="bg-black hover:bg-white/95 border-2 items-center justify-center rounded-full w-full py-3 px-3 text-xs text-white hover:text-black transition cursor-pointer font-bold text-center
            "
          >
            Sair do painel →
          </button>
        </div>
      </aside>

      {/* ÁREA CENTRAL */}
      <main className="flex-1 p-6 md:p-8 overflow-y-auto">
        {lowStockAlerts.length > 0 && activeMenu !== "novo" && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-2xl">⚠️</span>
              <div>
                <h3 className="text-sm font-bold text-red-800">
                  Alerta de Estoque Baixo ({lowStockAlerts.length}{" "}
                  {lowStockAlerts.length === 1
                    ? "item precisa"
                    : "itens precisam"}{" "}
                  de atenção)
                </h3>
                <p className="text-xs text-red-600 mt-0.5">
                  Itens abaixo do nível de segurança:{" "}
                  <strong>
                    {lowStockAlerts.map((i) => i.title).join(", ")}
                  </strong>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveMenu("estoque")}
              className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg shrink-0 transition cursor-pointer"
            >
              Gerenciar Reposição
            </button>
          </div>
        )}

        {/* VISÃO GERAL */}
        {activeMenu === "overview" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">
                Visão Geral da Operação
              </h2>
              <p className="text-sm text-gray-500">
                Resumo em tempo real do catálogo, campanhas e insumos.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <button
                type="button"
                onClick={() => setActiveMenu("catalogo")}
                className="bg-white p-5 rounded-2xl border border-gray-200 hover:border-pink-200 shadow-sm text-left transition cursor-pointer"
              >
                <p className="text-xs font-medium text-gray-500 uppercase">
                  Produtos no Catálogo
                </p>
                <p className="text-3xl font-extrabold text-gray-800 mt-2">
                  {catalogItems.length}
                </p>
                <p className="text-xs text-emerald-600 mt-1">
                  {catalogItems.filter((i) => i.isActive).length} ativos na
                  vitrine
                </p>
              </button>

              <button
                type="button"
                onClick={() => setActiveMenu("campanhas")}
                className="bg-white p-5 rounded-2xl border border-gray-200 hover:border-pink-200 shadow-sm text-left transition cursor-pointer"
              >
                <p className="text-xs font-medium text-gray-500 uppercase">
                  Campanhas / Eventos
                </p>
                <p className="text-3xl font-extrabold text-[#f374d3] mt-2">
                  {campaignItems.length}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Promoções e datas sazonais
                </p>
              </button>

              <button
                type="button"
                onClick={() => setActiveMenu("estoque")}
                className="bg-white p-5 rounded-2xl border border-gray-200 hover:border-pink-200 shadow-sm text-left transition cursor-pointer"
              >
                <p className="text-xs font-medium text-gray-500 uppercase">
                  Matéria-Prima / Insumos
                </p>
                <p className="text-3xl font-extrabold text-gray-800 mt-2">
                  {rawMaterials.length}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Papéis, laços, embalagens
                </p>
              </button>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                <p className="text-xs font-medium text-gray-500 uppercase">
                  Alertas de Reposição
                </p>
                <p
                  className={`text-3xl font-extrabold mt-2 ${
                    lowStockAlerts.length > 0
                      ? "text-red-600"
                      : "text-emerald-600"
                  }`}
                >
                  {lowStockAlerts.length}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Itens em nível crítico
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-gray-100 flex justify-between items-center">
                <h3 className="font-bold text-gray-800">
                  Termômetro de Estoque (Todos os Itens)
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveMenu("estoque")}
                  className="text-xs font-semibold text-[#f374d3] hover:underline cursor-pointer"
                >
                  Ver controle completo →
                </button>
              </div>

              <div className="divide-y divide-gray-100">
                {products.map((item) => {
                  const metrics = getStockMetrics(item);
                  return (
                    <div
                      key={item.id}
                      className="p-4 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-gray-800 truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-gray-400">
                          {item.theme === "MATERIA_PRIMA"
                            ? "Insumo"
                            : item.type}{" "}
                          - {item.stock ?? 0} un. disponíveis
                        </p>
                      </div>

                      <div className="w-36 sm:w-48 shrink-0">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-semibold text-gray-700">
                            {metrics.percentage}%
                          </span>
                          <span className={metrics.statusColor}>
                            {metrics.statusText}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${metrics.barColor}`}
                            style={{ width: `${metrics.percentage}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* CATÁLOGO & CAMPANHAS */}
        {(activeMenu === "catalogo" || activeMenu === "campanhas") && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">
                  {activeMenu === "catalogo"
                    ? "Catálogo de Produtos"
                    : "Campanhas, Eventos & Promoções"}
                </h2>
                <p className="text-sm text-gray-500">
                  {activeMenu === "catalogo"
                    ? "Gerencie todos os itens permanentes da loja."
                    : "Itens sazonais, kits promocionais e eventos especiais."}
                </p>
              </div>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nome ou tema..."
                className="px-3.5 py-2 bg-white border border-gray-300 rounded-xl text-sm"
              />
            </div>

            {loadingProducts ? (
              <p className="text-sm text-gray-500">Carregando...</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {(activeMenu === "catalogo"
                  ? filteredCatalog
                  : filteredCampaigns
                ).map((prod) => (
                  <ProductCard
                    key={prod.id}
                    product={prod}
                    busy={busyId === prod.id}
                    onToggleActive={handleToggleActive}
                    onEdit={setEditingProduct}
                    onDelete={setProductToDelete}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ESTOQUE & MATÉRIA-PRIMA (TABELA) */}
        {activeMenu === "estoque" && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">
                  Estoque & Matéria-Prima
                </h2>
                <p className="text-sm text-gray-500">
                  Ajuste quantidades rapidamente ou edite/remova itens.
                </p>
              </div>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nome ou tema..."
                className="px-3.5 py-2 bg-white border border-gray-300 rounded-xl text-sm"
              />
            </div>

            {loadingProducts ? (
              <p className="text-sm text-gray-500">Carregando...</p>
            ) : (
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-100 text-[11px] font-bold uppercase text-gray-400">
                      <th className="py-3.5 px-5">Item</th>
                      <th className="py-3.5 px-4">Tipo / Tema</th>
                      <th className="py-3.5 px-4">Nível</th>
                      <th className="py-3.5 px-4 text-center">Estoque</th>
                      <th className="py-3.5 px-5 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-sm">
                    {filteredStockItems.map((item) => {
                      const metrics = getStockMetrics(item);
                      const isBusy = busyId === item.id;
                      const currentStock = item.stock ?? 0;

                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-gray-50/70 transition"
                        >
                          <td className="py-4 px-5 font-bold text-gray-800">
                            {item.title}
                          </td>
                          <td className="py-4 px-4 text-xs text-gray-500">
                            {item.theme === "MATERIA_PRIMA"
                              ? "MATERIA_PRIMA • Insumo"
                              : `${item.type}${item.theme ? ` • ${item.theme}` : ""}`}
                          </td>
                          <td className="py-4 px-4">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold border ${metrics.badgeStyle}`}
                            >
                              {metrics.statusText} ({metrics.percentage}%)
                            </span>
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center justify-center gap-3">
                              <button
                                type="button"
                                disabled={isBusy || currentStock <= 0}
                                onClick={() =>
                                  handleQuickStockUpdate(
                                    item.id,
                                    currentStock - 1,
                                  )
                                }
                                aria-label="Diminuir estoque"
                                className="w-7 h-7 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 flex items-center justify-center text-gray-600 cursor-pointer disabled:opacity-40"
                              >
                                <Minus size={13} />
                              </button>

                              <span className="w-10 text-center font-extrabold text-gray-800">
                                {currentStock}
                              </span>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleQuickStockUpdate(
                                    item.id,
                                    currentStock + 1,
                                  )
                                }
                                aria-label="Aumentar estoque"
                                className="w-7 h-7 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 flex items-center justify-center text-gray-600 cursor-pointer disabled:opacity-40"
                              >
                                <Plus size={13} />
                              </button>
                            </div>
                          </td>
                          <td className="py-4 px-5">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleToggleActive(item)}
                                className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                                  item.isActive
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                    : "bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-200"
                                }`}
                              >
                                <Power size={13} />
                                <span>
                                  {item.isActive ? "Ativo" : "Desativado"}
                                </span>
                              </button>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setEditingProduct(item)}
                                className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                              >
                                <Pencil size={13} />
                                <span>Editar</span>
                              </button>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setProductToDelete(item)}
                                className="px-3 py-1.5 rounded-xl bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 size={13} />
                                <span>Remover</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* NOVO ITEM */}
        {activeMenu === "novo" && (
          <CreateItemForm
            loading={formLoading}
            error={formError}
            onSubmit={handleCreate}
            onCancel={() => setActiveMenu("overview")}
          />
        )}
      </main>

      {/* MODAL DE EDIÇÃO */}
      <EditProductModal
        product={editingProduct}
        saving={savingEdit}
        onClose={() => setEditingProduct(null)}
        onSave={handleSaveEdit}
        onDelete={(prod) => setProductToDelete(prod)}
      />

      {/* MODAL DE EXCLUSÃO */}
      <ConfirmDeleteModal
        product={productToDelete}
        deleting={isDeleting}
        onClose={() => setProductToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

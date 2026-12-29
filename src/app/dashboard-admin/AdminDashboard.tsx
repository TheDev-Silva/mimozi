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

export default function AdminDashboard() {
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

  async function handleLogin(e: React.ChangeEvent<HTMLFormElement>) {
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

  const { catalogItems, campaignItems, rawMaterials, lowStockAlerts } =
    useMemo(() => {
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
        catalogItems: catalog.filter(matches),
        campaignItems: campaigns.filter(matches),
        rawMaterials: raw.filter(matches),
        lowStockAlerts: alerts,
      };
    }, [products, searchTerm]);

  if (!token) {
    return (
      <div className="min-h-screen bg-[#fdf8fc] flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="max-w-sm w-full bg-white p-7 rounded-2xl border border-pink-100 shadow-sm space-y-4"
        >
          <div className="text-center">
            <span className="inline-block px-3 py-1 bg-pink-50 text-[#d94eb8] rounded-full text-xs font-bold mb-2">
              Mimozi Admin
            </span>
            <h1 className="text-xl font-extrabold text-gray-800">
              Acesso Restrito
            </h1>
          </div>

          {loginError && (
            <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-lg text-center border border-red-100">
              {loginError}
            </p>
          )}

          <input
            type="password"
            required
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
            placeholder="Senha de acesso"
            className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#f374d3]"
          />

          <button
            type="submit"
            disabled={loadingLogin}
            className="w-full py-2.5 bg-[#f374d3] hover:bg-[#e05bc0] text-white font-bold rounded-xl text-sm cursor-pointer transition"
          >
            {loadingLogin ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      {/* BARRA LATERAL */}
      <aside className="w-full md:w-64 bg-white border-r border-gray-200 p-4 flex flex-col justify-between shrink-0">
        <div className="space-y-1.5">
          <div className="px-2 py-3 font-extrabold text-gray-800 flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#f374d3]" />
            Mimozi{" "}
            <span className="font-normal text-gray-400 text-sm">ERP</span>
          </div>

          {(
            [
              ["overview", "📊 Visão Geral", lowStockAlerts.length],
              ["catalogo", "🛍️ Catálogo", catalogItems.length],
              ["campanhas", "🎉 Campanhas", campaignItems.length],
              ["estoque", "📦 Estoque & Insumos", rawMaterials.length],
            ] as [MenuSection, string, number][]
          ).map(([key, label, count]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveMenu(key)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                activeMenu === key
                  ? "bg-pink-50 text-[#d94eb8]"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <span>{label}</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                {count}
              </span>
            </button>
          ))}

          <div className="pt-4 mt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setActiveMenu("novo")}
              className="w-full py-2.5 px-4 bg-[#f374d3] hover:bg-[#e05bc0] text-white font-bold rounded-xl text-sm transition shadow-xs cursor-pointer"
            >
              + Novo Item
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-6 text-left px-3 py-2 text-xs font-medium text-gray-500 hover:text-red-600 cursor-pointer"
        >
          Sair do painel →
        </button>
      </aside>

      {/* ÁREA PRINCIPAL */}
      <main className="flex-1 p-6 md:p-8 overflow-y-auto space-y-6">
        {lowStockAlerts.length > 0 && activeMenu !== "novo" && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="text-xs text-red-700">
              <strong className="font-bold text-red-800">
                Estoque baixo ({lowStockAlerts.length}):
              </strong>{" "}
              {lowStockAlerts.map((item) => item.title).join(", ")}
            </div>
            <button
              type="button"
              onClick={() => setActiveMenu("estoque")}
              className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg shrink-0 cursor-pointer"
            >
              Ver Estoque
            </button>
          </div>
        )}

        {activeMenu === "overview" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl">
            <div className="bg-white p-5 rounded-2xl border border-gray-200">
              <p className="text-xs text-gray-500 uppercase">Catálogo</p>
              <p className="text-3xl font-extrabold text-gray-800 mt-1">
                {catalogItems.length}
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-gray-200">
              <p className="text-xs text-gray-500 uppercase">Campanhas</p>
              <p className="text-3xl font-extrabold text-[#f374d3] mt-1">
                {campaignItems.length}
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-gray-200">
              <p className="text-xs text-gray-500 uppercase">Insumos</p>
              <p className="text-3xl font-extrabold text-gray-800 mt-1">
                {rawMaterials.length}
              </p>
            </div>
          </div>
        )}

        {(activeMenu === "catalogo" ||
          activeMenu === "campanhas" ||
          activeMenu === "estoque") && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-gray-800">
                {activeMenu === "catalogo"
                  ? "Catálogo"
                  : activeMenu === "campanhas"
                    ? "Campanhas"
                    : "Estoque & Insumos"}
              </h2>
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
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(activeMenu === "catalogo"
                  ? catalogItems
                  : activeMenu === "campanhas"
                    ? campaignItems
                    : rawMaterials
                ).map((prod) => (
                  <ProductCard
                    key={prod.id}
                    product={prod}
                    busy={busyId === prod.id}
                    onToggleActive={handleToggleActive}
                    onEdit={setEditingProduct}
                    onDelete={setProductToDelete}
                    onQuickStockUpdate={
                      activeMenu === "estoque"
                        ? handleQuickStockUpdate
                        : undefined
                    }
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeMenu === "novo" && (
          <CreateItemForm
            loading={formLoading}
            error={formError}
            onSubmit={handleCreate}
            onCancel={() => setActiveMenu("overview")}
          />
        )}
      </main>

      {/* MODAL UNIFICADO DE EDIÇÃO / REVISÃO */}
      <EditProductModal
        product={editingProduct}
        saving={savingEdit}
        onClose={() => setEditingProduct(null)}
        onSave={handleSaveEdit}
        onDelete={(prod) => setProductToDelete(prod)}
      />

      {/* MODAL DE CONFIRMAÇÃO DE EXCLUSÃO */}
      <ConfirmDeleteModal
        product={productToDelete}
        deleting={isDeleting}
        onClose={() => setProductToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight, Clock, Package } from "lucide-react";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333"
).replace(/\/+$/, "");

const STATUS_TAB: Record<string, string> = {
  PENDING: "Em preparação",
  WAITING: "Aguardando envio / retirada",
  OUT_FOR_DELIVERY: "Saiu para entrega",
  DELIVERED: "Entregue",
};

interface CustomerOrder {
  id: string;
  createdAt: string;
  totalAmount?: number | string | null;
  deliveryStatus: string;
  items?: Array<{
    quantity?: number;
    product?: { title?: string } | null;
  }>;
}

const formatBRL = (value: number | string | null | undefined) =>
  Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

export default function MeusPedidosPage() {
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const loadOrders = async () => {
      setLoading(true);
      setError("");

      try {
        const token =
          typeof window !== "undefined"
            ? localStorage.getItem("@mimozi_token")
            : null;

        const res = await fetch(`${API_URL}/orders/me`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          signal: controller.signal,
        });

        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(
            body.error || "Não foi possível carregar seus pedidos.",
          );
        }

        const data = await res.json();
        setOrders(data.orders ?? data ?? []);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error ? err.message : "Erro ao buscar seus pedidos.",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadOrders();
    return () => controller.abort();
  }, []);

  return (
    <main className="min-h-screen bg-[#fdf8fc] px-4 py-8 sm:px-6 font-fredoka">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-pink-100 bg-white px-3.5 py-2 text-sm font-bold text-gray-700 transition hover:border-primary/40 hover:text-primary"
        >
          <ArrowLeft size={16} /> Voltar para a loja
        </Link>

        <header>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">
            Meus Pedidos
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Acompanhe o status da produção e envie suas fotos quando o pagamento
            for confirmado.
          </p>
        </header>

        {loading && (
          <div className="rounded-3xl border border-pink-100 bg-white p-8 text-center text-sm font-semibold text-gray-500">
            Carregando seus pedidos...
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700"
          >
            {error}
          </div>
        )}

        {!loading && !error && orders.length === 0 && (
          <div className="rounded-3xl border border-pink-100 bg-white p-8 text-center space-y-3">
            <Package size={32} className="mx-auto text-primary/60" />
            <p className="text-sm font-bold text-gray-700">
              Você ainda não fez nenhum pedido.
            </p>
            <Link
              href="/#catalogo"
              className="inline-flex items-center justify-center rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-white hover:bg-primary/90 transition"
            >
              Ver catálogo
            </Link>
          </div>
        )}

        {!loading && orders.length > 0 && (
          <ul className="space-y-3">
            {orders.map((order) => {
              const shortCode = order.id.slice(0, 8).toUpperCase();
              const statusLabel =
                STATUS_TAB[(order.deliveryStatus || "PENDING").toUpperCase()] ||
                order.deliveryStatus;
              const firstItem = order.items?.[0]?.product?.title;
              const totalItems = (order.items ?? []).reduce(
                (acc, item) => acc + (item.quantity ?? 1),
                0,
              );

              return (
                <li key={order.id}>
                  <Link
                    href={`/meus-pedidos/${order.id}`}
                    className="flex items-center justify-between gap-4 rounded-3xl border border-pink-100 bg-white p-5 transition hover:border-primary/40 hover:shadow-xs"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-gray-800">
                          Pedido #{shortCode}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-pink-50 border border-pink-200 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                          <Clock size={12} /> {statusLabel}
                        </span>
                      </div>

                      <p className="text-xs text-gray-500 truncate">
                        {firstItem
                          ? `${firstItem}${totalItems > 1 ? ` (+${totalItems - 1})` : ""}`
                          : `${totalItems} item(ns)`}{" "}
                        •{" "}
                        {new Date(order.createdAt).toLocaleDateString("pt-BR")}
                      </p>

                      <p className="text-sm font-bold text-primary">
                        {formatBRL(order.totalAmount)}
                      </p>
                    </div>

                    <ChevronRight
                      size={20}
                      className="shrink-0 text-gray-400"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}

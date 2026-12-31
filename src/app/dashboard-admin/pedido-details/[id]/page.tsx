"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  Save,
  Truck,
  User,
} from "lucide-react";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333"
).replace(/\/+$/, "");

const PREPARATION_LIMIT_DAYS = 5;

const STATUS_TAB: Record<
  string,
  { label: string; badgeClass: string; isCompleted?: boolean }
> = {
  PENDING: {
    label: "Pendente / Em preparação",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  WAITING: {
    label: "Aguardando envio / retirada",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  OUT_FOR_DELIVERY: {
    label: "Saiu para entrega",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
    isCompleted: true,
  },
  DELIVERED: {
    label: "Entregue",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    isCompleted: true,
  },
};

const PAYMENT_METHOD_LABEL: Record<string, string> = {
  PIX: "PIX",
  CARD: "Cartão",
  PIX_DEPOSIT: "PIX (Sinal 50%)",
};

interface OrderItem {
  id: string;
  quantity?: number;
  unitPrice?: number | string;
  totalPrice?: number | string;
  details?: string | null;
  product?: {
    id: string;
    title: string;
    media?: Array<{ url?: string }>;
  } | null;
}

interface OrderDetail {
  id: string;
  createdAt: string;
  subtotal?: number | string | null;
  totalAmount?: number | string | null;
  requiresDeposit?: boolean;
  depositAmount?: number | string | null;
  paymentMethod?: string | null;
  fileDeliveryMethod?: string | null;
  customerNotes?: string | null;
  deliveryStatus: string;
  trackingCode?: string | null;
  shippingMethod?: string | null;
  shippingServiceName?: string | null;
  shippingPrice?: number | string | null;
  estimatedDistanceKm?: number | string | null;
  zipCode?: string | null;
  street?: string | null;
  number?: string | null;
  complement?: string | null;
  neighborhood?: string | null;
  city?: string | null;
  state?: string | null;
  user?: {
    id: string;
    name?: string | null;
    email?: string | null;
    phone?: string | null;
  } | null;
  items?: OrderItem[];
}

const formatBRL = (value: number | string | null | undefined) =>
  Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

const formatZip = (zip?: string | null) => {
  const digits = (zip || "").replace(/\D/g, "");
  return digits.length === 8
    ? `${digits.slice(0, 5)}-${digits.slice(5)}`
    : zip || "";
};

function getPreparationStatus(createdAt: string, deliveryStatus?: string) {
  const start = new Date(createdAt);
  const now = new Date();
  const elapsedDays = Math.max(
    0,
    Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)),
  );
  const remainingDays = PREPARATION_LIMIT_DAYS - elapsedDays;

  const statusInfo = STATUS_TAB[(deliveryStatus || "").toUpperCase()];
  const isCompleted = Boolean(statusInfo?.isCompleted);
  const isOverdue = !isCompleted && elapsedDays > PREPARATION_LIMIT_DAYS;
  const isDueToday = !isCompleted && elapsedDays === PREPARATION_LIMIT_DAYS;

  const deadline = new Date(start);
  deadline.setDate(deadline.getDate() + PREPARATION_LIMIT_DAYS);

  return {
    elapsedDays,
    remainingDays,
    isCompleted,
    isOverdue,
    isDueToday,
    deadline,
    progressPercent: Math.min(
      100,
      Math.round((elapsedDays / PREPARATION_LIMIT_DAYS) * 100),
    ),
  };
}

export default function PedidoDetailsPage() {
  const searchParams = useSearchParams();
  const params = useParams<{ id?: string }>();
  const pedidoId = searchParams.get("id") || params?.id || "";

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedStatus, setSelectedStatus] = useState("PENDING");
  const [trackingCode, setTrackingCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    if (!pedidoId) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const loadOrder = async () => {
      setLoading(true);
      setError("");

      try {
        const token =
          typeof window !== "undefined"
            ? localStorage.getItem("mimoziadmin_token")
            : null;

        const res = await fetch(
          `${API_URL}/admin/orders/${encodeURIComponent(pedidoId)}`,
          {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            signal: controller.signal,
          },
        );

        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || "Não foi possível carregar o pedido.");
        }

        const data = await res.json();
        const loadedOrder: OrderDetail = data.order ?? data;
        setOrder(loadedOrder);
        setSelectedStatus(loadedOrder.deliveryStatus || "PENDING");
        setTrackingCode(loadedOrder.trackingCode || "");
      } catch (err) {
        if (controller.signal.aborted) return;
        setOrder(null);
        setError(
          err instanceof Error
            ? err.message
            : "Erro ao buscar detalhes do pedido.",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadOrder();
    return () => controller.abort();
  }, [pedidoId]);

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;

    setSaving(true);
    setSaveMessage("");
    setError("");

    try {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("@mimozi_token")
          : null;

      const res = await fetch(
        `${API_URL}/admin/orders/${encodeURIComponent(order.id)}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            deliveryStatus: selectedStatus,
            trackingCode: trackingCode.trim() || null,
          }),
        },
      );

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Erro ao atualizar status do pedido.");
      }

      const data = await res.json();
      setOrder((prev) =>
        prev
          ? {
              ...prev,
              deliveryStatus: data.order?.deliveryStatus ?? selectedStatus,
              trackingCode:
                data.order?.trackingCode ?? (trackingCode.trim() || null),
            }
          : prev,
      );
      setSaveMessage("Status atualizado com sucesso!");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao salvar alterações.",
      );
    } finally {
      setSaving(false);
    }
  };

  const prep = order
    ? getPreparationStatus(order.createdAt, order.deliveryStatus)
    : null;

  const statusMeta = order
    ? STATUS_TAB[(order.deliveryStatus || "").toUpperCase()] || {
        label: order.deliveryStatus || "Não informado",
        badgeClass: "bg-gray-100 text-gray-700 border-gray-200",
      }
    : null;

  const formattedAddress = order
    ? [
        [order.street, order.number ? `nº ${order.number}` : ""]
          .filter(Boolean)
          .join(", "),
        order.complement || "",
        order.neighborhood || "",
        order.city && order.state
          ? `${order.city}/${order.state}`
          : order.city || "",
        order.zipCode ? `CEP ${formatZip(order.zipCode)}` : "",
      ]
        .filter(Boolean)
        .join(" • ") || "Endereço não informado (ou retirada no ateliê)"
    : "";

  const shippingLabel =
    order?.shippingServiceName || order?.shippingMethod || "Não informado";

  const items = order?.items ?? [];

  return (
    <main className="min-h-screen bg-[#fdf8fc] px-4 py-8 sm:px-6 lg:px-8 font-fredoka">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/dashboard-admin/finance"
            className="inline-flex items-center gap-2 rounded-xl bg-white border border-pink-100 px-3.5 py-2 text-sm font-bold text-gray-700 shadow-xs transition hover:border-primary/40 hover:text-primary"
          >
            <ArrowLeft size={16} /> Voltar ao Financeiro
          </Link>

          <span className="text-xs font-bold uppercase tracking-wide text-gray-400">
            Dashboard Admin • Mimozi
          </span>
        </div>

        <header className="flex flex-col gap-3 rounded-3xl border border-pink-100 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-block rounded-full bg-pink-50 px-3 py-1 text-xs font-bold text-primary">
              📦 Detalhes do Pedido
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-gray-800">
              {pedidoId
                ? `Pedido #${pedidoId.slice(0, 8).toUpperCase()}`
                : "Pedido não identificado"}
            </h1>
            {order && (
              <p className="mt-1 text-xs text-gray-500">
                Realizado em {new Date(order.createdAt).toLocaleString("pt-BR")}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {statusMeta && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold ${statusMeta.badgeClass}`}
              >
                {statusMeta.label}
              </span>
            )}

            {prep?.isCompleted ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                <CheckCircle2 size={14} /> No prazo
              </span>
            ) : prep?.isOverdue ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-red-100 px-3 py-1.5 text-xs font-bold text-red-700">
                <AlertTriangle size={14} /> Atrasado ({prep.elapsedDays}d)
              </span>
            ) : prep ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-pink-200 bg-pink-50 px-3 py-1.5 text-xs font-bold text-primary">
                <Clock size={14} /> Dia {prep.elapsedDays} de{" "}
                {PREPARATION_LIMIT_DAYS}
              </span>
            ) : null}
          </div>
        </header>

        {loading && (
          <div className="rounded-2xl border border-pink-100 bg-white p-8 text-center text-sm font-semibold text-gray-500">
            Carregando detalhes do pedido...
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

        {prep?.isOverdue && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-red-300 bg-red-50 p-4 text-red-900"
          >
            <AlertTriangle className="mt-0.5 shrink-0 text-red-600" size={20} />
            <div>
              <p className="text-sm font-bold uppercase">
                Urgente: prazo de preparação excedido!
              </p>
              <p className="mt-0.5 text-xs">
                Este pedido está em preparação há{" "}
                <strong>{prep.elapsedDays} dias</strong> (
                {Math.abs(prep.remainingDays)} dia(s) acima do limite de{" "}
                {PREPARATION_LIMIT_DAYS} dias).
              </p>
            </div>
          </div>
        )}

        {prep?.isDueToday && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900"
          >
            <Clock className="mt-0.5 shrink-0 text-amber-600" size={20} />
            <div>
              <p className="text-sm font-bold uppercase">
                Atenção: último dia de preparação
              </p>
              <p className="mt-0.5 text-xs">
                O prazo de {PREPARATION_LIMIT_DAYS} dias vence hoje (
                {prep.deadline.toLocaleDateString("pt-BR")}).
              </p>
            </div>
          </div>
        )}

        {order && prep && (
          <>
            {/* Barra de preparação */}
            <section className="rounded-3xl border border-pink-100 bg-white p-6 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-gray-800">
                  Prazo de Preparação ({PREPARATION_LIMIT_DAYS} dias)
                </h2>
                <span className="text-xs font-semibold text-gray-500">
                  Início:{" "}
                  {new Date(order.createdAt).toLocaleDateString("pt-BR")} •
                  Limite: {prep.deadline.toLocaleDateString("pt-BR")}
                </span>
              </div>

              <div className="h-3 w-full overflow-hidden rounded-full bg-pink-50">
                <div
                  style={{ width: `${prep.progressPercent}%` }}
                  className={`h-full rounded-full transition-all ${
                    prep.isCompleted
                      ? "bg-emerald-500"
                      : prep.isOverdue
                        ? "bg-red-500"
                        : prep.isDueToday
                          ? "bg-amber-500"
                          : "bg-primary"
                  }`}
                />
              </div>

              <p className="text-xs text-gray-500">
                {prep.isCompleted
                  ? "Pedido já saiu da etapa de preparação."
                  : prep.isOverdue
                    ? `Passou ${Math.abs(prep.remainingDays)} dia(s) do prazo de preparação. Priorize o envio.`
                    : prep.remainingDays === 0
                      ? "Prazo se encerra hoje."
                      : `Restam ${prep.remainingDays} dia(s) dentro do prazo.`}
              </p>
            </section>

            {/* Atualizar Status */}
            <section className="rounded-3xl border border-pink-100 bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-gray-800 mb-3">
                Atualizar Status da Entrega
              </h2>
              <form
                onSubmit={handleSaveStatus}
                className="grid gap-3 sm:grid-cols-3 sm:items-end"
              >
                <div>
                  <label className="block text-[11px] font-bold uppercase text-gray-500 mb-1">
                    Status
                  </label>
                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-primary focus:outline-none"
                  >
                    {Object.entries(STATUS_TAB).map(([key, meta]) => (
                      <option key={key} value={key}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-gray-500 mb-1">
                    Código / Link de Rastreio
                  </label>
                  <input
                    type="text"
                    value={trackingCode}
                    onChange={(e) => setTrackingCode(e.target.value)}
                    placeholder="Opcional"
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-primary focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition hover:bg-primary/90 disabled:opacity-50 cursor-pointer"
                >
                  <Save size={15} />
                  {saving ? "Salvando..." : "Salvar Status"}
                </button>
              </form>

              {saveMessage && (
                <p className="mt-3 text-xs font-semibold text-emerald-700">
                  {saveMessage}
                </p>
              )}
            </section>

            {/* Cliente + Frete/Pagamento */}
            <div className="grid gap-6 md:grid-cols-2">
              <section className="rounded-3xl border border-pink-100 bg-white p-6 shadow-xs space-y-2.5">
                <h2 className="flex items-center gap-2 text-base font-bold text-gray-800">
                  <User size={18} className="text-primary" /> Cliente e Endereço
                </h2>
                <p className="text-sm text-gray-700">
                  <strong>Nome:</strong> {order.user?.name || "Não informado"}
                </p>
                <p className="text-sm text-gray-700">
                  <strong>E-mail:</strong>{" "}
                  {order.user?.email || "Não informado"}
                </p>
                <p className="text-sm text-gray-700">
                  <strong>Telefone:</strong>{" "}
                  {order.user?.phone || "Não informado"}
                </p>
                <div className="pt-2 border-t border-pink-50 flex items-start gap-2 text-sm text-gray-700">
                  <MapPin size={16} className="shrink-0 mt-0.5 text-primary" />
                  <span>{formattedAddress}</span>
                </div>
                {order.customerNotes && (
                  <p className="rounded-xl bg-pink-50/60 border border-pink-100 p-3 text-xs text-gray-700">
                    <strong>Observação do cliente:</strong>{" "}
                    {order.customerNotes}
                  </p>
                )}
              </section>

              <section className="rounded-3xl border border-pink-100 bg-white p-6 shadow-xs space-y-2.5">
                <h2 className="flex items-center gap-2 text-base font-bold text-gray-800">
                  <Truck size={18} className="text-primary" /> Pagamento e Frete
                </h2>
                <p className="text-sm text-gray-700">
                  <strong>Forma de pagamento:</strong>{" "}
                  {(order.paymentMethod &&
                    PAYMENT_METHOD_LABEL[order.paymentMethod]) ||
                    order.paymentMethod ||
                    "Não informado"}
                </p>
                <p className="text-sm text-gray-700">
                  <strong>Modalidade de entrega:</strong> {shippingLabel}
                </p>
                {order.estimatedDistanceKm != null && (
                  <p className="text-sm text-gray-700">
                    <strong>Distância estimada:</strong>{" "}
                    {Number(order.estimatedDistanceKm).toFixed(1)} km
                  </p>
                )}
                <p className="text-sm text-gray-700">
                  <strong>Valor do frete:</strong>{" "}
                  {Number(order.shippingPrice || 0) === 0
                    ? "Grátis / Retirada"
                    : formatBRL(order.shippingPrice)}
                </p>
                <p className="text-sm text-gray-700">
                  <strong>Subtotal:</strong> {formatBRL(order.subtotal)}
                </p>
                {order.requiresDeposit && (
                  <p className="text-sm text-amber-700">
                    <strong>Sinal (50%):</strong>{" "}
                    {formatBRL(order.depositAmount)}
                  </p>
                )}
                <p className="pt-2 border-t border-pink-50 text-base font-bold text-primary">
                  Total do pedido: {formatBRL(order.totalAmount)}
                </p>
              </section>
            </div>

            {/* Itens */}
            <section className="rounded-3xl border border-pink-100 bg-white p-6 shadow-xs">
              <h2 className="flex items-center gap-2 text-base font-bold text-gray-800 mb-3">
                <Package size={18} className="text-primary" /> Itens do Pedido
              </h2>

              {items.length === 0 ? (
                <p className="text-sm text-gray-500">
                  Nenhum item registrado para este pedido.
                </p>
              ) : (
                <ul className="divide-y divide-pink-50">
                  {items.map((item, idx) => {
                    const qty = item.quantity ?? 1;
                    const lineTotal =
                      item.totalPrice ?? Number(item.unitPrice || 0) * qty;
                    const title = item.product?.title || `Item ${idx + 1}`;
                    return (
                      <li
                        key={item.id || `${title}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                      >
                        <div>
                          <p className="font-bold text-gray-800">
                            {qty}x {title}
                          </p>
                          {item.details && (
                            <p className="text-xs text-gray-500">
                              {item.details}
                            </p>
                          )}
                        </div>
                        <span className="font-bold text-gray-800">
                          {formatBRL(lineTotal)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}

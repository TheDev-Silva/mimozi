"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useSession } from "next-auth/react";
import {
  Search,
  PackageCheck,
  Truck,
  Phone,
  Sparkles,
  MapPin,
  CreditCard,
  QrCode,
  Mail,
  X,
  Printer,
} from "lucide-react";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333";

export type DeliveryStatus =
  | "PENDING"
  | "PREPARING"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED";

interface AdminOrderItem {
  id: string;
  title: string;
  details: string | null;
  quantity: number;
  physicalUnits: number;
  unitPrice: string | number;
  subtotal: string | number;
}

export interface AdminOrder {
  id: string;
  subtotal: string | number;
  totalAmount: string | number;
  requiresDeposit: boolean;
  depositAmount: string | number | null;
  paymentMethod: "PIX" | "CARD" | string;
  fileDeliveryMethod: "EMAIL" | "WHATSAPP" | string;
  customerNotes: string | null;
  shippingMethod: string;
  shippingServiceName: string | null;
  shippingPrice: number;
  estimatedDistanceKm: number | null;
  zipCode: string | null;
  street: string | null;
  number: string | null;
  complement: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  deliveryStatus: DeliveryStatus;
  trackingCode: string | null;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    document?: string | null;
  };
  items: AdminOrderItem[];
}

export const STATUS_TABS: Array<{
  key: "ALL" | DeliveryStatus;
  label: string;
}> = [
  { key: "ALL", label: "Todos" },
  { key: "PENDING", label: "Aguardando" },
  { key: "PREPARING", label: "Em Produção" },
  { key: "OUT_FOR_DELIVERY", label: "Saiu p/ Entrega" },
  { key: "DELIVERED", label: "Entregues" },
];

const STATUS_BADGES: Record<
  DeliveryStatus,
  { label: string; badgeClass: string }
> = {
  PENDING: {
    label: "Aguardando",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  PREPARING: {
    label: "Em Produção",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  OUT_FOR_DELIVERY: {
    label: "Saiu p/ Entrega",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
  },
  DELIVERED: {
    label: "Entregue",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};

function formatCurrency(val: number | string) {
  return `R$ ${Number(val || 0)
    .toFixed(2)
    .replace(".", ",")}`;
}

export default function AdminPedidosPage() {
  const { data: session } = useSession();

  const [order, setOrder] = useState<AdminOrderItem | null>(null);
  const [labelAttempts, setLabelAttempts] = useState<Record<string, number>>(
    {},
  );
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [activeTab, setActiveTab] = useState<"ALL" | DeliveryStatus>("ALL");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>(
    {},
  );
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  /* GERAÇÃO DE ETIQUETAS PÓS COTAÇÃO */
  const [generatingLabelId, setGeneratingLabelId] = useState<string | null>(
    null,
  );
  const [labelUrls, setLabelUrls] = useState<Record<string, string>>({});
  const [labelError, setLabelError] = useState<string>("");

  const getToken = useCallback(() => {
    return (
      (session as { backendToken?: string } | null)?.backendToken ||
      (typeof window !== "undefined"
        ? localStorage.getItem("@mimozi_token")
        : null)
    );
  }, [session]);

  const handleGenerateLabel = async (order: AdminOrder) => {
    const token = getToken();
    if (!token) return;

    setGeneratingLabelId(order.id);
    setLabelError("");

    const serviceNameUpper = (order.shippingServiceName || "").toUpperCase();
    const methodMatch = (order.shippingMethod || "").match(/\d+/);
    const fallbackServiceId = methodMatch
      ? Number(methodMatch[0])
      : serviceNameUpper.includes("PAC")
        ? 1
        : serviceNameUpper.includes("SEDEX")
          ? 2
          : undefined;

    try {
      const res = await fetch(
        `${API_URL}/admin/orders/${order.id}/melhor-envio/label`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...(fallbackServiceId ? { serviceId: fallbackServiceId } : {}),
          }),
        },
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setLabelError(
          data.error || "Não foi possível gerar a etiqueta no Melhor Envio.",
        );
        return;
      }

      const currentAttempts = labelAttempts[order.id] ?? 0;
      const alreadyHasLabel = Boolean(
        labelUrls[order.id] || order.trackingCode || currentAttempts > 0,
      );

      if (alreadyHasLabel) {
        const confirmed = window.confirm(
          `A etiqueta do pedido #${order.id.slice(0, 8).toUpperCase()} já foi gerada anteriormente (${currentAttempts}x nesta sessão). Deseja tentar gerar/consultar novamente?`,
        );
        if (!confirmed) return;
      }

      if (data.trackingCode) {
        setTrackingDrafts((prev) => ({
          ...prev,
          [order.id]: data.trackingCode,
        }));
        setOrders((prev) =>
          prev.map((o) =>
            o.id === order.id ? { ...o, trackingCode: data.trackingCode } : o,
          ),
        );
      }

      setLabelAttempts((prev) => ({
        ...prev,
        [order.id]: (prev[order.id] ?? 0) + 1,
      }));

      if (data.printUrl) {
        setLabelUrls((prev) => ({ ...prev, [order.id]: data.printUrl }));
        window.open(data.printUrl, "_blank", "noopener,noreferrer");
      }
    } catch {
      setLabelError("Erro de conexão ao gerar etiqueta no Melhor Envio.");
    } finally {
      setGeneratingLabelId(null);
    }
  };

  const normalizeSearch = (value?: string | null) =>
    (value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();

  const filteredOrders = useMemo(() => {
    const query = normalizeSearch(search).replace(/^#/, "");
    if (!query) return orders;

    const queryDigits = query.replace(/\D/g, "");

    return orders.filter((order) => {
      const id = normalizeSearch(order.id);
      const shortId = id.slice(0, 8);
      const userName = normalizeSearch(order.user?.name);
      const userEmail = normalizeSearch(order.user?.email);
      const tracking = normalizeSearch(order.trackingCode);
      const notes = normalizeSearch(order.customerNotes);
      const phoneDigits = (order.user?.phone || "").replace(/\D/g, "");
      const itemTitles = (order.items ?? [])
        .map((item) => normalizeSearch(item.title))
        .join(" ");

      return (
        id.includes(query) ||
        shortId.includes(query) ||
        userName.includes(query) ||
        userEmail.includes(query) ||
        tracking.includes(query) ||
        notes.includes(query) ||
        itemTitles.includes(query) ||
        (queryDigits.length >= 4 && phoneDigits.includes(queryDigits))
      );
    });
  }, [orders, search]);

  const fetchOrders = useCallback(
    async (searchValue: string, signal?: AbortSignal) => {
      const token = getToken();
      if (!token) return;

      setIsLoading(true);
      setError("");

      try {
        const url = new URL(`${API_URL}/admin/orders`);
        url.searchParams.set("status", activeTab);

        const normalizedSearch = searchValue.trim().replace(/^#/, "");
        if (normalizedSearch) {
          url.searchParams.set("search", normalizedSearch);
        }

        const res = await fetch(url.toString(), {
          headers: { Authorization: `Bearer ${token}` },
          signal,
        });
        const data = await res.json();

        if (!res.ok) {
          setError(data.error || "Não foi possível carregar os pedidos.");
          return;
        }

        const list: AdminOrder[] = data.orders || [];
        setOrders(list);

        const drafts: Record<string, string> = {};
        for (const ord of list) {
          drafts[ord.id] = ord.trackingCode || "";
        }
        setTrackingDrafts(drafts);
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
        setError("Erro de conexão com o servidor.");
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [activeTab, getToken],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void fetchOrders(search, controller.signal);
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [fetchOrders, search]);

  const handleStatusUpdate = async (
    orderId: string,
    newStatus: DeliveryStatus,
  ) => {
    const token = getToken();
    if (!token) return;

    setUpdatingId(orderId);
    try {
      const res = await fetch(`${API_URL}/admin/orders/${orderId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          deliveryStatus: newStatus,
          trackingCode: trackingDrafts[orderId] ?? "",
        }),
      });

      if (res.ok) {
        const { order } = await res.json();
        setOrders((prev) =>
          prev
            .map((o) =>
              o.id === orderId
                ? {
                    ...o,
                    deliveryStatus: order.deliveryStatus,
                    trackingCode: order.trackingCode,
                  }
                : o,
            )
            .filter((o) =>
              activeTab === "ALL" ? true : o.deliveryStatus === activeTab,
            ),
        );
      }
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 space-y-6">
      {/* Cabeçalho e busca */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <PackageCheck className="text-primary" size={24} /> Fila de Pedidos
          </h1>
          <p className="text-xs sm:text-sm text-gray-500">
            Acompanhe a produção, confira o sinal de 50% e atualize o rastreio.
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar código, cliente, telefone ou rastreio..."
            className="w-full pl-9 pr-9 py-2.5 bg-white border border-gray-200 rounded-2xl text-sm focus:outline-none focus:border-primary"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Limpar busca"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Abas de Status */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                active
                  ? "bg-primary text-white shadow-xs"
                  : "bg-white text-gray-600 border border-pink-100 hover:bg-pink-50"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {(error || labelError) && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700">
          {labelError || error}
        </div>
      )}

      {/* Lista de Pedidos */}
      {isLoading ? (
        <div className="bg-white rounded-3xl border border-pink-100 p-10 text-center text-sm text-gray-400">
          Carregando pedidos...
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-pink-100 p-10 text-center text-sm text-gray-400">
          {search
            ? `Nenhum pedido encontrado para "${search}".`
            : "Nenhum pedido encontrado neste filtro."}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const orderCode = order.id.slice(0, 8).toUpperCase();

            const isCarrierOrder = ![
              "PICKUP",
              "pickup",
              "LOCAL_MOTO",
              "moto-express",
            ].includes(order.shippingMethod);
            const hasDocument =
              (order.user?.document || "").replace(/\D/g, "").length === 11;
            const badge = STATUS_BADGES[order.deliveryStatus];
            const cleanPhone = order.user.phone?.replace(/\D/g, "");
            const whatsappHref = cleanPhone
              ? `https://wa.me/${cleanPhone.startsWith("55") ? cleanPhone : `55${cleanPhone}`}?text=${encodeURIComponent(
                  `Olá ${order.user.name}! Aqui é da Mimozi 💖 Sobre o seu pedido #${orderCode}...`,
                )}`
              : null;

            const fullAddress =
              order.shippingMethod === "PICKUP"
                ? "Retirada no Ateliê (Fortaleza)"
                : [
                    order.street,
                    order.number ? `nº ${order.number}` : null,
                    order.complement,
                    order.neighborhood,
                    order.city && order.state
                      ? `${order.city}/${order.state}`
                      : order.city,
                    order.zipCode ? `CEP ${order.zipCode}` : null,
                  ]
                    .filter(Boolean)
                    .join(" • ");

            return (
              <div
                key={order.id}
                className="bg-white rounded-3xl border border-pink-100 p-5 sm:p-6 space-y-4 shadow-2xs"
              >
                {/* Topo do Card */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      href={`/dashboard-admin/pedidos/${order.id}`}
                      className="text-sm font-bold bg-gray-900 text-white px-3 py-1 rounded-xl hover:bg-gray-800 transition"
                    >
                      #{orderCode}
                    </Link>
                    <div>
                      <p className="font-bold text-gray-800 text-sm">
                        {order.user.name}
                      </p>
                      <p className="text-xs text-gray-400">
                        {new Date(order.createdAt).toLocaleString("pt-BR")} •{" "}
                        {order.user.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isCarrierOrder && !hasDocument && (
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        Sem CPF
                      </span>
                    )}
                    {whatsappHref && (
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-bold transition"
                      >
                        <Phone size={14} /> WhatsApp
                      </a>
                    )}
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full border ${badge.badgeClass}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                </div>

                {/* Itens */}
                <div className="bg-rose-50/40 rounded-2xl p-3.5 space-y-2 text-xs sm:text-sm">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="text-gray-700">
                        <strong className="text-gray-900">
                          {item.quantity}
                        </strong>{" "}
                        {item.title}{" "}
                        {item.details && (
                          <span className="text-gray-500">
                            ({item.details})
                          </span>
                        )}
                        <span className="ml-2 text-[11px] font-bold text-primary bg-pink-100/70 px-2 py-0.5 rounded-full">
                          {item.quantity} un físicas
                        </span>
                      </div>
                      <span className="font-bold text-gray-800">
                        {formatCurrency(item.subtotal)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Metadados de Entrega, Pagamento e Observações */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-gray-600">
                  <div className="space-y-1">
                    <p className="font-bold text-gray-800 flex items-center gap-1.5">
                      <Truck size={14} className="text-primary" />
                      {order.shippingServiceName || order.shippingMethod} (
                      {order.shippingPrice === 0
                        ? "Grátis"
                        : formatCurrency(order.shippingPrice)}
                      )
                    </p>
                    <p className="flex items-start gap-1.5 text-gray-500">
                      <MapPin
                        size={14}
                        className="text-gray-400 shrink-0 mt-0.5"
                      />
                      {fullAddress || "Endereço não informado"}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <p className="font-bold text-gray-800 flex items-center gap-1.5">
                      {order.paymentMethod === "PIX" ? (
                        <QrCode size={14} className="text-primary" />
                      ) : (
                        <CreditCard size={14} className="text-primary" />
                      )}
                      Pagamento: {order.paymentMethod}
                    </p>
                    <p className="flex items-center gap-1.5 text-gray-500">
                      <Mail size={14} className="text-gray-400" />
                      Envio das fotos:{" "}
                      <strong>{order.fileDeliveryMethod}</strong>
                    </p>
                  </div>
                </div>

                {order.requiresDeposit && order.depositAmount && (
                  <div className="p-3 rounded-2xl bg-pink-50 border border-pink-200 text-xs text-pink-900 flex items-center gap-2 font-medium">
                    <Sparkles size={15} className="text-primary shrink-0" />
                    Pedido com regra de Sinal 50%:{" "}
                    <strong>{formatCurrency(order.depositAmount)}</strong> para
                    iniciar produção.
                  </div>
                )}

                {order.customerNotes && (
                  <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-100 text-xs text-amber-900">
                    📝 <strong>Observações do cliente:</strong>{" "}
                    {order.customerNotes}
                  </div>
                )}

                {/* Barra de Ação: Status + Rastreio + Total */}
                <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <select
                    value={order.deliveryStatus}
                    disabled={updatingId === order.id}
                    onChange={(e) =>
                      handleStatusUpdate(
                        order.id,
                        e.target.value as DeliveryStatus,
                      )
                    }
                    className="px-3.5 py-2 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 bg-white"
                  >
                    <option value="PENDING">Aguardando</option>
                    <option value="PREPARING">Em Produção</option>
                    <option value="OUT_FOR_DELIVERY">Saiu para Entrega</option>
                    <option value="DELIVERED">Entregue</option>
                  </select>

                  <div className="flex flex-1 gap-1.5">
                    <input
                      type="text"
                      placeholder="Código de rastreio (Correios / Transp.)"
                      value={trackingDrafts[order.id] ?? ""}
                      onChange={(e) =>
                        setTrackingDrafts((prev) => ({
                          ...prev,
                          [order.id]: e.target.value,
                        }))
                      }
                      className="flex-1 px-3.5 py-2 border border-gray-200 rounded-xl text-xs"
                    />
                    <button
                      type="button"
                      disabled={updatingId === order.id}
                      onClick={() =>
                        handleStatusUpdate(order.id, order.deliveryStatus)
                      }
                      className="px-4 py-2 bg-gray-900 text-white rounded-xl text-xs font-bold hover:bg-gray-800 disabled:opacity-50 transition cursor-pointer"
                    >
                      Salvar
                    </button>
                  </div>

                  <div className="sm:ml-auto text-right">
                    <span className="text-xs text-gray-400 block">Total</span>
                    <span className="text-base font-bold text-primary">
                      {formatCurrency(order.totalAmount)}
                    </span>
                  </div>
                </div>

                {isCarrierOrder &&
                  (labelAttempts[order.id] ? (
                    <a
                      href={labelAttempts[order.id] as any}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition"
                    >
                      <Printer size={14} /> Imprimir Etiqueta
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled={generatingLabelId === order.id}
                      onClick={() => handleGenerateLabel(order)}
                      className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2 bg-primary text-white rounded-xl text-xs font-bold hover:bg-primary/90 disabled:opacity-50 transition cursor-pointer"
                    >
                      <Printer size={14} />
                      {generatingLabelId === order.id
                        ? "Gerando..."
                        : "Gerar Etiqueta"}
                    </button>
                  ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

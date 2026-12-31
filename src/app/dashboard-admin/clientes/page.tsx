"use client";

import React, { useEffect, useState, useCallback, Suspense } from "react";
import { useSession } from "next-auth/react";
import {
  Search,
  Users,
  ShoppingBag,
  Phone,
  MapPin,
  X,
  Package,
  Truck,
  Sparkles,
  ArrowLeft,
  Copy,
  Check,
  Send,
  MessageSquareText,
} from "lucide-react";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333";

interface CustomerSummary {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  role: string;
  city: string | null;
  state: string | null;
  neighborhood: string | null;
  createdAt: string;
  accounts: Array<{ provider: "LOCAL" | "GOOGLE" | "QUICK_CHECKOUT" }>;
  ordersCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
}

interface OrderItemDetail {
  id: string;
  title: string;
  details: string | null;
  quantity: number;
  physicalUnits: number;
  unitPrice: string | number;
  subtotal: string | number;
}

interface OrderDetail {
  id: string;
  subtotal: string | number;
  totalAmount: string | number;
  requiresDeposit: boolean;
  depositAmount: string | number | null;
  paymentMethod: string;
  fileDeliveryMethod: string;
  customerNotes: string | null;
  shippingMethod: string;
  shippingServiceName: string | null;
  shippingPrice: number;
  zipCode: string | null;
  street: string | null;
  number: string | null;
  complement: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  deliveryStatus: "PENDING" | "PREPARING" | "OUT_FOR_DELIVERY" | "DELIVERED";
  trackingCode: string | null;
  createdAt: string;
  items: OrderItemDetail[];
}

interface CustomerFull extends CustomerSummary {
  zipCode: string | null;
  street: string | null;
  number: string | null;
  complement: string | null;
  orders: OrderDetail[];
}

type WhatsAppTemplateId =
  | "PENDING_PAYMENT"
  | "MISSING_PHOTOS"
  | "ONLY_REGISTERED"
  | "PROMO_LAUNCH"
  | "ORDER_UPDATE";

interface WhatsAppTarget {
  customer: CustomerSummary;
  order?: OrderDetail;
}

const STATUS_LABELS: Record<
  OrderDetail["deliveryStatus"],
  { label: string; color: string }
> = {
  PENDING: {
    label: "Aguardando",
    color: "bg-amber-50 text-amber-700 border-amber-200",
  },
  PREPARING: {
    label: "Em Produção",
    color: "bg-blue-50 text-blue-700 border-blue-200",
  },
  OUT_FOR_DELIVERY: {
    label: "Saiu p/ Entrega",
    color: "bg-purple-50 text-purple-700 border-purple-200",
  },
  DELIVERED: {
    label: "Entregue",
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};

const PROVIDER_LABELS: Record<string, string> = {
  GOOGLE: "Google",
  QUICK_CHECKOUT: "Cadastro Rápido",
  LOCAL: "E-mail/Senha",
};

function formatCurrency(val: number | string) {
  return `R$ ${Number(val || 0)
    .toFixed(2)
    .replace(".", ",")}`;
}

function buildWhatsAppTemplates(
  customer: CustomerSummary,
  order?: OrderDetail,
): Array<{
  id: WhatsAppTemplateId;
  title: string;
  badge: string;
  text: string;
}> {
  const firstName = customer.name.trim().split(" ")[0] || "cliente";
  const orderCode = order ? `#${order.id.slice(0, 6).toUpperCase()}` : "";
  const orderTotal = order ? formatCurrency(order.totalAmount) : null;

  return [
    {
      id: "PENDING_PAYMENT",
      title: "Pagamento em pendência",
      badge: "Cobrança gentil",
      text: order
        ? `Oi ${firstName}! 💖 Passando aqui da *Mimozi* sobre o seu pedido *${orderCode}* (${orderTotal}). Notamos que o pagamento ainda está pendente — se quiser, posso te ajudar a concluir ou tirar qualquer dúvida!`
        : `Oi ${firstName}! 💖 Passando aqui da *Mimozi* para saber se você conseguiu concluir o pagamento do seu pedido. Se precisar de ajuda ou quiser retomar, me chama por aqui!`,
    },
    {
      id: "MISSING_PHOTOS",
      title: "Fotos / artes ausentes",
      badge: "Produção",
      text: order
        ? `Oi ${firstName}! ✨ Tudo bem? Seu pedido *${orderCode}* está aguardando o envio das fotos/artes para seguir para a impressão. Você prefere mandar por aqui ou pelo nosso e-mail em alta qualidade?`
        : `Oi ${firstName}! ✨ Tudo bem? Passando da *Mimozi* para lembrar do envio das suas fotos/artes para iniciarmos a produção. Pode mandar por aqui ou avisar se precisar de ajuda!`,
    },
    {
      id: "ONLY_REGISTERED",
      title: "Só tem cadastro (incentivo)",
      badge: "Reativação",
      text: `Oi ${firstName}! 💕 Vi que você já criou seu cadastro na *Mimozi*, mas ainda não finalizou nenhum pedido. Se quiser montar um kit personalizado, polaroids ou presentes, te ajudo a escolher!`,
    },
    {
      id: "PROMO_LAUNCH",
      title: "Lançamento / Promoção",
      badge: "Campanha",
      text: `Oi ${firstName}! 🎉 Novidade na *Mimozi*! Estamos com condições especiais e combos personalizados por tempo limitado${
        customer.city ? ` para ${customer.city}` : ""
      }. Quer que eu te mande o catálogo com os destaques de hoje?`,
    },
    {
      id: "ORDER_UPDATE",
      title: "Andamento / Rastreio",
      badge: "Pós-venda",
      text: order
        ? `Oi ${firstName}! 📦 Atualização do seu pedido *${orderCode}*: status atual *${STATUS_LABELS[order.deliveryStatus].label}*${
            order.trackingCode ? ` • Rastreio: *${order.trackingCode}*` : ""
          }. Qualquer coisa estou por aqui!`
        : `Oi ${firstName}! 📦 Passando para atualizar o andamento do seu pedido na *Mimozi*. Qualquer dúvida, é só responder por aqui!`,
    },
  ];
}

function getWhatsAppUrl(phone: string, message: string) {
  const cleanPhone = phone.replace(/\D/g, "");
  const normalizedPhone = cleanPhone.startsWith("55")
    ? cleanPhone
    : `55${cleanPhone}`;
  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
}

export default function AdminClientesPage() {
  const { data: session } = useSession();

  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // Drawer de detalhes
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerFull | null>(
    null,
  );
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>(
    {},
  );
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  // Modal de mensagens prontas do WhatsApp
  const [whatsAppTarget, setWhatsAppTarget] = useState<WhatsAppTarget | null>(
    null,
  );
  const [selectedTemplateId, setSelectedTemplateId] =
    useState<WhatsAppTemplateId>("ONLY_REGISTERED");
  const [customMessage, setCustomMessage] = useState("");
  const [copiedMessage, setCopiedMessage] = useState(false);

  const getToken = useCallback(() => {
    return (
      (session as any)?.backendToken || localStorage.getItem("@mimozi_token")
    );
  }, [session]);

  const fetchCustomers = useCallback(
    async (searchTerm: string) => {
      const token = getToken();
      if (!token) return;

      setIsLoading(true);
      setError("");
      try {
        const url = new URL(`${API_URL}/admin/customers`);
        if (searchTerm.trim()) {
          url.searchParams.set("search", searchTerm.trim());
        }

        const res = await fetch(url.toString(), {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();

        if (!res.ok) {
          setError(data.error || "Não foi possível carregar os clientes.");
          return;
        }

        setCustomers(data.customers || []);
      } catch {
        setError("Erro de conexão com o servidor.");
      } finally {
        setIsLoading(false);
      }
    },
    [getToken],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCustomers(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, fetchCustomers]);

  const openWhatsAppModal = (
    customer: CustomerSummary,
    order?: OrderDetail,
  ) => {
    const templates = buildWhatsAppTemplates(customer, order);
    const defaultTemplate: WhatsAppTemplateId = order
      ? order.deliveryStatus === "PENDING"
        ? "PENDING_PAYMENT"
        : "ORDER_UPDATE"
      : customer.ordersCount === 0
        ? "ONLY_REGISTERED"
        : "PROMO_LAUNCH";

    const chosen =
      templates.find((t) => t.id === defaultTemplate) || templates[0];

    setWhatsAppTarget({ customer, order });
    setSelectedTemplateId(chosen.id);
    setCustomMessage(chosen.text);
    setCopiedMessage(false);
  };

  const handleSelectTemplate = (templateId: WhatsAppTemplateId) => {
    if (!whatsAppTarget) return;
    const templates = buildWhatsAppTemplates(
      whatsAppTarget.customer,
      whatsAppTarget.order,
    );
    const chosen = templates.find((t) => t.id === templateId);
    setSelectedTemplateId(templateId);
    if (chosen) {
      setCustomMessage(chosen.text);
    }
    setCopiedMessage(false);
  };

  const handleCopyMessage = async () => {
    if (!customMessage.trim()) return;
    try {
      await navigator.clipboard.writeText(customMessage);
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 1800);
    } catch {
      // ignora caso o navegador bloqueie clipboard
    }
  };

  const openCustomerDetail = async (customerId: string) => {
    const token = getToken();
    if (!token) return;

    setIsLoadingDetail(true);
    try {
      const res = await fetch(`${API_URL}/admin/customers/${customerId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.customer) {
        setSelectedCustomer(data.customer);
        const drafts: Record<string, string> = {};
        for (const ord of data.customer.orders || []) {
          drafts[ord.id] = ord.trackingCode || "";
        }
        setTrackingDrafts(drafts);
      }
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleUpdateOrderStatus = async (
    orderId: string,
    deliveryStatus: OrderDetail["deliveryStatus"],
  ) => {
    const token = getToken();
    if (!token || !selectedCustomer) return;

    setUpdatingOrderId(orderId);
    try {
      const res = await fetch(`${API_URL}/admin/orders/${orderId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          deliveryStatus,
          trackingCode: trackingDrafts[orderId] ?? "",
        }),
      });

      if (res.ok) {
        const { order } = await res.json();
        setSelectedCustomer((prev) =>
          prev
            ? {
                ...prev,
                orders: prev.orders.map((o) =>
                  o.id === orderId
                    ? {
                        ...o,
                        deliveryStatus: order.deliveryStatus,
                        trackingCode: order.trackingCode,
                      }
                    : o,
                ),
              }
            : null,
        );
      }
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const totalClientes = customers.length;
  const clientesComPedidos = customers.filter((c) => c.ordersCount > 0).length;
  const faturamentoTotal = customers.reduce(
    (acc, c) => acc + Number(c.totalSpent || 0),
    0,
  );

  const activeTemplates = whatsAppTarget
    ? buildWhatsAppTemplates(whatsAppTarget.customer, whatsAppTarget.order)
    : [];

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 space-y-6 font-fredoka">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard-admin"
            className="flex items-center gap-2 text-gray-500 hover:text-gray-700 transition pb-4"
          >
            <ArrowLeft size={24} />
            <span className="text-sm font-medium">Voltar ao Painel</span>
          </Link>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Users className="text-primary" size={24} /> Clientes & Pedidos
          </h1>
          <p className="text-xs sm:text-sm text-gray-500">
            Consulte cadastros, endereços salvos e atualize o andamento dos
            pedidos.
          </p>
        </div>

        {/* Busca */}
        <div className="relative w-full sm:w-80">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar nome, e-mail ou WhatsApp..."
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-2xl text-sm focus:outline-none focus:border-primary"
          />
        </div>
      </div>

      {/* Cards de resumo */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-pink-100">
          <p className="text-xs text-gray-500 font-medium">Total de Clientes</p>
          <p className="text-2xl font-bold text-gray-800 mt-1">
            {totalClientes}
          </p>
        </div>
        <div className="bg-white p-5 rounded-3xl border border-pink-100">
          <p className="text-xs text-gray-500 font-medium">
            Clientes com Pedidos
          </p>
          <p className="text-2xl font-bold text-primary mt-1">
            {clientesComPedidos}
          </p>
        </div>
        <div className="bg-white p-5 rounded-3xl border border-pink-100">
          <p className="text-xs text-gray-500 font-medium">
            Faturamento Acumulado
          </p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">
            {formatCurrency(faturamentoTotal)}
          </p>
        </div>
      </div>

      {/* Lista de clientes */}
      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="bg-white rounded-3xl border border-pink-100 p-10 text-center text-sm text-gray-400">
          Carregando clientes...
        </div>
      ) : customers.length === 0 ? (
        <div className="bg-white rounded-3xl border border-pink-100 p-10 text-center text-sm text-gray-400">
          Nenhum cliente encontrado.
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-pink-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 text-[11px] uppercase text-gray-400 bg-rose-50/40">
                  <th className="py-3.5 px-5">Cliente</th>
                  <th className="py-3.5 px-4">Contato</th>
                  <th className="py-3.5 px-4">Localização</th>
                  <th className="py-3.5 px-4">Origem</th>
                  <th className="py-3.5 px-4 text-center">Pedidos</th>
                  <th className="py-3.5 px-4 text-right">Total Gasto</th>
                  <th className="py-3.5 px-5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {customers.map((customer) => {
                  const hasPhone = Boolean(customer.phone?.replace(/\D/g, ""));

                  return (
                    <tr
                      key={customer.id}
                      className="hover:bg-rose-50/30 transition"
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          {customer.avatarUrl ? (
                            <img
                              src={customer.avatarUrl}
                              alt={customer.name}
                              className="w-9 h-9 rounded-full object-cover border border-pink-100"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-pink-100 text-primary font-bold text-xs flex items-center justify-center uppercase">
                              {customer.name.slice(0, 2)}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-gray-800 flex items-center gap-1.5">
                              {customer.name}
                              {customer.role === "ADMIN" && (
                                <span className="text-[10px] bg-gray-800 text-white px-2 py-0.5 rounded-full">
                                  ADMIN
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-gray-400">
                              Desde{" "}
                              {new Date(customer.createdAt).toLocaleDateString(
                                "pt-BR",
                              )}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-xs">
                        <p className="text-gray-700">{customer.email}</p>
                        {customer.phone && (
                          <p className="text-gray-500 mt-0.5">
                            {customer.phone}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-xs text-gray-600">
                        {customer.city ? (
                          <span>
                            {customer.neighborhood
                              ? `${customer.neighborhood}, `
                              : ""}
                            {customer.city}/{customer.state || "CE"}
                          </span>
                        ) : (
                          <span className="text-gray-400">Não informado</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1">
                          {customer.accounts.map((acc, idx) => (
                            <span
                              key={idx}
                              className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 font-medium"
                            >
                              {PROVIDER_LABELS[acc.provider] || acc.provider}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center justify-center min-w-7 px-2 py-0.5 rounded-full text-xs font-bold bg-pink-50 text-primary">
                          {customer.ordersCount}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right font-bold text-gray-800">
                        {formatCurrency(customer.totalSpent)}
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {hasPhone && (
                            <button
                              type="button"
                              onClick={() => openWhatsAppModal(customer)}
                              title="Escolher mensagem pronta no WhatsApp"
                              className="p-2 rounded-xl bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition cursor-pointer"
                            >
                              <Phone size={15} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openCustomerDetail(customer.id)}
                            className="px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90 transition cursor-pointer"
                          >
                            Ver detalhes
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal de mensagens prontas do WhatsApp */}
      {whatsAppTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-white rounded-3xl border border-pink-100 shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                  <MessageSquareText size={20} className="text-emerald-600" />
                  Mensagem pronta • {whatsAppTarget.customer.name}
                </h2>
                <p className="text-xs text-gray-500">
                  {whatsAppTarget.customer.phone}
                  {whatsAppTarget.order
                    ? ` • Pedido #${whatsAppTarget.order.id.slice(0, 6).toUpperCase()}`
                    : ` • ${whatsAppTarget.customer.ordersCount} pedido(s)`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWhatsAppTarget(null)}
                className="p-2 rounded-xl hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {activeTemplates.map((tpl) => {
                const active = selectedTemplateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleSelectTemplate(tpl.id)}
                    className={`text-left p-3 rounded-2xl border transition cursor-pointer ${
                      active
                        ? "border-emerald-500 bg-emerald-50/70"
                        : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-gray-800">
                        {tpl.title}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-white border border-gray-200 text-gray-500">
                        {tpl.badge}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Prévia (você pode ajustar antes de enviar)
              </label>
              <textarea
                rows={5}
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                className="w-full rounded-2xl border border-gray-200 p-3.5 text-sm text-gray-700 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopyMessage}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-gray-100 text-gray-700 text-xs font-bold hover:bg-gray-200 transition cursor-pointer"
              >
                {copiedMessage ? <Check size={15} /> : <Copy size={15} />}
                {copiedMessage ? "Copiado!" : "Copiar texto"}
              </button>

              {whatsAppTarget.customer.phone && (
                <a
                  href={getWhatsAppUrl(
                    whatsAppTarget.customer.phone,
                    customMessage,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition"
                >
                  <Send size={14} /> Abrir no WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Drawer lateral de detalhes do cliente */}
      {(selectedCustomer || isLoadingDetail) && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
          <div className="w-full max-w-2xl bg-white h-full overflow-y-auto p-6 space-y-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-gray-800">
                  {isLoadingDetail
                    ? "Carregando ficha..."
                    : selectedCustomer?.name}
                </h2>
                {selectedCustomer && (
                  <p className="text-xs text-gray-500">
                    {selectedCustomer.email}{" "}
                    {selectedCustomer.phone
                      ? `• ${selectedCustomer.phone}`
                      : ""}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {selectedCustomer?.phone && (
                  <button
                    type="button"
                    onClick={() => openWhatsAppModal(selectedCustomer)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100 transition cursor-pointer"
                  >
                    <Phone size={14} /> WhatsApp
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedCustomer(null)}
                  className="p-2 rounded-xl hover:bg-gray-100 text-gray-500 cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {selectedCustomer && (
              <>
                <div className="p-4 rounded-2xl bg-rose-50/50 border border-pink-100 space-y-1 text-xs">
                  <p className="font-bold text-gray-800 flex items-center gap-1.5">
                    <MapPin size={14} className="text-primary" /> Endereço
                    Padrão Salvo
                  </p>
                  {selectedCustomer.street || selectedCustomer.zipCode ? (
                    <p className="text-gray-600">
                      {[
                        selectedCustomer.street,
                        selectedCustomer.number
                          ? `nº ${selectedCustomer.number}`
                          : null,
                        selectedCustomer.complement,
                        selectedCustomer.neighborhood,
                        selectedCustomer.city && selectedCustomer.state
                          ? `${selectedCustomer.city}/${selectedCustomer.state}`
                          : selectedCustomer.city,
                        selectedCustomer.zipCode
                          ? `CEP ${selectedCustomer.zipCode}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" • ")}
                    </p>
                  ) : (
                    <p className="text-gray-400">
                      Cliente ainda não possui endereço padrão cadastrado.
                    </p>
                  )}
                </div>

                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2">
                    <ShoppingBag size={16} className="text-primary" /> Histórico
                    de Pedidos ({selectedCustomer.orders.length})
                  </h3>

                  {selectedCustomer.orders.length === 0 ? (
                    <p className="text-xs text-gray-400 bg-gray-50 p-4 rounded-2xl">
                      Este cliente ainda não realizou pedidos.
                    </p>
                  ) : (
                    selectedCustomer.orders.map((order) => {
                      const statusMeta = STATUS_LABELS[order.deliveryStatus];

                      return (
                        <div
                          key={order.id}
                          className="border border-gray-200 rounded-2xl p-4 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="text-xs font-bold text-gray-800">
                                Pedido #{order.id.slice(0, 6).toUpperCase()}
                              </span>
                              <span className="text-[11px] text-gray-400 ml-2">
                                {new Date(order.createdAt).toLocaleString(
                                  "pt-BR",
                                )}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              {selectedCustomer.phone && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    openWhatsAppModal(selectedCustomer, order)
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold hover:bg-emerald-100 transition cursor-pointer"
                                >
                                  <Phone size={12} /> Mensagem
                                </button>
                              )}
                              <span
                                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${statusMeta.color}`}
                              >
                                {statusMeta.label}
                              </span>
                            </div>
                          </div>

                          <div className="bg-gray-50 rounded-xl p-3 space-y-1.5 text-xs">
                            {order.items.map((item) => (
                              <div
                                key={item.id}
                                className="flex justify-between gap-2"
                              >
                                <span className="text-gray-700">
                                  <strong>{item.quantity}x</strong> {item.title}{" "}
                                  {item.details ? `(${item.details})` : ""}
                                  <span className="text-gray-400 ml-1">
                                    [{item.physicalUnits} un físicas]
                                  </span>
                                </span>
                                <span className="font-bold text-gray-800">
                                  {formatCurrency(item.subtotal)}
                                </span>
                              </div>
                            ))}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-600">
                            <p className="flex items-center gap-1.5">
                              <Truck size={14} className="text-primary" />
                              {order.shippingServiceName ||
                                order.shippingMethod}{" "}
                              ({formatCurrency(order.shippingPrice)})
                            </p>
                            <p className="flex items-center gap-1.5">
                              <Package size={14} className="text-primary" />
                              {order.paymentMethod} • Artes via{" "}
                              {order.fileDeliveryMethod}
                            </p>
                          </div>

                          {order.requiresDeposit && order.depositAmount && (
                            <p className="text-[11px] bg-pink-50 text-pink-800 px-3 py-1.5 rounded-xl flex items-center gap-1.5 font-medium">
                              <Sparkles size={13} className="text-primary" />
                              Regra de Sinal 50%:{" "}
                              <strong>
                                {formatCurrency(order.depositAmount)}
                              </strong>{" "}
                              para iniciar
                            </p>
                          )}

                          {order.customerNotes && (
                            <p className="text-[11px] text-gray-600 bg-amber-50/70 p-2.5 rounded-xl">
                              📝 <strong>Obs:</strong> {order.customerNotes}
                            </p>
                          )}

                          <div className="pt-2 border-t border-gray-100 flex flex-col sm:flex-row gap-2">
                            <select
                              value={order.deliveryStatus}
                              disabled={updatingOrderId === order.id}
                              onChange={(e) =>
                                handleUpdateOrderStatus(
                                  order.id,
                                  e.target
                                    .value as OrderDetail["deliveryStatus"],
                                )
                              }
                              className="px-3 py-2 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 bg-white"
                            >
                              <option value="PENDING">Aguardando</option>
                              <option value="PREPARING">Em Produção</option>
                              <option value="OUT_FOR_DELIVERY">
                                Saiu para Entrega
                              </option>
                              <option value="DELIVERED">Entregue</option>
                            </select>

                            <div className="flex flex-1 gap-1.5">
                              <input
                                type="text"
                                placeholder="Código de rastreio (opcional)"
                                value={trackingDrafts[order.id] ?? ""}
                                onChange={(e) =>
                                  setTrackingDrafts((prev) => ({
                                    ...prev,
                                    [order.id]: e.target.value,
                                  }))
                                }
                                className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-xs"
                              />
                              <button
                                type="button"
                                disabled={updatingOrderId === order.id}
                                onClick={() =>
                                  handleUpdateOrderStatus(
                                    order.id,
                                    order.deliveryStatus,
                                  )
                                }
                                className="px-3 py-2 bg-gray-800 text-white rounded-xl text-xs font-bold hover:bg-gray-700 disabled:opacity-50 cursor-pointer"
                              >
                                Salvar
                              </button>
                            </div>

                            <div className="sm:ml-auto flex items-center font-bold text-sm text-primary">
                              Total: {formatCurrency(order.totalAmount)}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function ClientesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#fdf8fc] flex items-center justify-center p-6 text-sm text-gray-500">
          Carregando...
        </div>
      }
    >
      {/* <ProductDetailsContent /> */}
    </Suspense>
  );
}

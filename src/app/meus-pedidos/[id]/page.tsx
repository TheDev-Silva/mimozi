"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  Mail,
  MessageCircle,
  Package,
  Truck,
} from "lucide-react";
import {
  CompleteProfileModal,
  CustomerShippingAlertCard,
} from "../../dashboard-admin/pedido-details/ModalEdit";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333"
).replace(/\/+$/, "");

const STORE_WHATSAPP = (process.env.WHATSAPP_MIMOZI || "5541988420291").replace(
  /\D/g,
  "",
);

const STORE_EMAIL =
  process.env.NEXT_PUBLIC_STORE_EMAIL ||
  "contatomimozi.personalizados@gmail.com";

const STATUS_TAB: Record<string, { label: string; step: number }> = {
  PENDING: { label: "Em preparação", step: 1 },
  WAITING: { label: "Aguardando envio / retirada", step: 2 },
  OUT_FOR_DELIVERY: { label: "Saiu para entrega", step: 3 },
  DELIVERED: { label: "Entregue", step: 4 },
};

interface OrderItem {
  id: string;
  quantity?: number;
  unitPrice?: number | string;
  totalPrice?: number | string;
  physicalUnits: number;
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
  shippingPrice?: number | string | null;
  shippingServiceName?: string | null;
  shippingMethod?: string | null;
  quantity: string;
  city?: string | null;
  state?: string | null;
  deliveryStatus: string;

  trackingCode?: string | null;
  fileDeliveryMethod?: "WHATSAPP" | "EMAIL" | string | null;
  payments?: Array<{
    status?: string;
    totalPaidAmount?: number | string | null;
    installments?: number | null;
  }>;
  user?: {
    id?: string;
    name?: string | null;
    email?: string | null;
    phone?: string | null;
    document?: string | null;
    hasPassword?: boolean;
  } | null;
  items?: OrderItem[];
}

const formatBRL = (value: number | string | null | undefined) =>
  Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

function normalizeText(value?: string | null) {
  return (value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export default function MeuPedidoDetailsPage() {
  const params = useParams<{ id?: string }>();
  const orderId = params?.id || "";

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingMethod, setSavingMethod] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isResumingPayment, setIsResumingPayment] = useState(false);

  const APPROVED_PAYMENT_STATUSES = new Set([
    "PAID",
    "APPROVED",
    "PARTIALLY_PAID",
    "COMPLETED",
    "AUTHORIZED",
  ]);

  useEffect(() => {
    if (!orderId) {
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
            ? localStorage.getItem("@mimozi_token")
            : null;

        const res = await fetch(
          `${API_URL}/orders/${encodeURIComponent(orderId)}`,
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
        setOrder(data.order ?? data);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error ? err.message : "Erro ao buscar seu pedido.",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadOrder();
    return () => controller.abort();
  }, [orderId]);

  const handleChooseDeliveryMethod = async (method: "WHATSAPP" | "EMAIL") => {
    if (!order) return;
    setSavingMethod(true);
    try {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("@mimozi_token")
          : null;

      const res = await fetch(
        `${API_URL}/orders/${encodeURIComponent(order.id)}/file-delivery`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ fileDeliveryMethod: method }),
        },
      );

      if (res.ok) {
        setOrder((prev) =>
          prev ? { ...prev, fileDeliveryMethod: method } : prev,
        );
      }
    } finally {
      setSavingMethod(false);
    }
  };

  const shortCode = orderId ? orderId.slice(0, 8).toUpperCase() : "";
  const latestPayment = order?.payments?.[0];
  const rawPaymentStatus = String(
    latestPayment?.status ||
      (order as { paymentStatus?: string } | null)?.paymentStatus ||
      "",
  ).toUpperCase();

  const paymentConfirmed = APPROVED_PAYMENT_STATUSES.has(rawPaymentStatus);

  const statusMeta =
    STATUS_TAB[(order?.deliveryStatus || "PENDING").toUpperCase()] ||
    STATUS_TAB.PENDING;

  const normalizedMethod = normalizeText(order?.shippingMethod);
  const normalizedCity = normalizeText(order?.city);
  const isPickup =
    normalizedMethod === "pickup" || normalizedMethod.includes("retirada");
  const isLocalMoto =
    normalizedMethod === "moto-express" ||
    normalizedMethod === "moto_express" ||
    normalizedMethod.includes("moto");
  const isOutsideFortaleza =
    !isPickup &&
    !isLocalMoto &&
    (Boolean(normalizedCity && normalizedCity !== "fortaleza") ||
      Boolean(normalizedMethod));

  const totalPhotos = (order?.items ?? []).reduce((acc, item) => {
    const qty = Number(item.quantity ?? 0);
    return acc + (Number.isFinite(qty) ? qty : 0);
  }, 0);

  const itemsBreakdown = (order?.items ?? [])
    .map((item) => {
      const qty = Number(item.quantity ?? 0);
      const title = item.product?.title || item.product?.title || "Item";
      const details = item.details ? ` (${item.details})` : "";
      return `• ${qty} foto(s)/arte(s) — ${title}${details}`;
    })
    .join("\n");

  const hasDocument =
    (order?.user?.document || "").replace(/\D/g, "").length === 11;
  const hasPhone = Boolean((order?.user?.phone || "").replace(/\D/g, ""));

  const whatsappSupportUrl = `https://wa.me/${STORE_WHATSAPP}?text=${encodeURIComponent(
    `Olá, Mimozi! Gostaria de acompanhar meu pedido #${shortCode}.`,
  )}`;

  const whatsappFilesUrl = `https://wa.me/${STORE_WHATSAPP}?text=${encodeURIComponent(
    `Olá, equipe Mimozi!,
    \n\n, Estou enviando as ${totalPhotos} fotos/artes referentes ao meu pedido #${shortCode}:
    ${itemsBreakdown},
    ,\n\n
    Como prefiro que fiquem organizadas / detalhes do projeto:,\n\n
    (descreva aqui a ordem das fotos, cores, textos ou observações),\n\n
    
    Obrigado(a)!`,
  )}`;

  const handleOpenGmail = () => {
    const url = new URL("https://mail.google.com/mail/u/0/#inbox");
    url.searchParams.set("view", "cm");
    url.searchParams.set("fs", "1");
    url.searchParams.set("to", STORE_EMAIL);
    url.searchParams.set(
      "su",
      `Fotos/Artes do Pedido #${shortCode} (${totalPhotos})un.`,
    );
    url.searchParams.set(
      "body",
      `Olá, equipe Mimozi!\n\n. Segue em anexo as fotos/artes referentes ao meu pedido #${shortCode}: ${itemsBreakdown},\n\n para alinharmos melhor a organização das fotos e detalhes do projeto,\n\n vou enviar as observações do projeto pelo whatsapp Obrigado(a)!`,
    );

    window.open(url.toString(), "_blank", "noopener,noreferrer");
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(STORE_EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // ignora erro de clipboard
    }
  };

  const authToken =
    typeof window !== "undefined"
      ? localStorage.getItem("@mimozi_token")
      : null;

  const isPaid = Boolean(
    order?.payments?.some((p) =>
      ["approved", "paid", "authorized"].includes(
        String(p.status || "")
          .toLowerCase()
          .trim(),
      ),
    ),
  );

  const handleResumePayment = async () => {
    const token =
      (authToken as { backendToken?: string } | null)?.backendToken ||
      (typeof window !== "undefined"
        ? localStorage.getItem("@mimozi_token")
        : null);

    if (!token) {
      alert("Faça login para finalizar o pagamento.");
      return;
    }

    setIsResumingPayment(true);
    try {
      const res = await fetch(`${API_URL}/payments/mercadopago/preference`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ orderId: orderId }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.checkoutUrl) {
        alert(data?.error || "Não foi possível abrir o checkout.");
        return;
      }

      window.location.href = data.checkoutUrl;
    } catch {
      alert("Erro de conexão ao abrir o checkout.");
    } finally {
      setIsResumingPayment(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#fdf8fc] px-4 py-8 sm:px-6 font-fredoka">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          href="/meus-pedidos"
          className="inline-flex items-center gap-2 rounded-xl border border-pink-100 bg-white px-3.5 py-2 text-sm font-bold text-gray-700 transition hover:border-primary/40 hover:text-primary"
        >
          <ArrowLeft size={16} /> Meus Pedidos
        </Link>

        {loading && (
          <div className="rounded-3xl border border-pink-100 bg-white p-8 text-center text-sm font-semibold text-gray-500">
            Carregando seu pedido...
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

        {order && (
          <>
            {/* Cabeçalho */}
            <header className="rounded-3xl border border-pink-100 bg-white p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase text-primary">
                    Acompanhamento do Pedido
                  </p>
                  <h1 className="text-2xl font-bold text-gray-800">
                    Pedido #{shortCode}
                  </h1>
                  <p className="text-xs text-gray-500">
                    Feito em {new Date(order.createdAt).toLocaleString("pt-BR")}
                  </p>
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-pink-200 bg-pink-50 px-3.5 py-1.5 text-xs font-bold text-primary">
                  <Clock size={14} /> {statusMeta.label}
                </span>
              </div>

              {/* Linha do tempo simples */}
              <div className="grid grid-cols-4 gap-2 pt-3">
                {[
                  { label: "Preparação", step: 1 },
                  { label: "Pronto", step: 2 },
                  { label: "A caminho", step: 3 },
                  { label: "Entregue", step: 4 },
                ].map((s) => (
                  <div key={s.step} className="space-y-1">
                    <div
                      className={`h-2 rounded-full ${
                        statusMeta.step >= s.step ? "bg-primary" : "bg-pink-100"
                      }`}
                    />
                    <p
                      className={`text-[10px] font-bold text-center ${
                        statusMeta.step >= s.step
                          ? "text-primary"
                          : "text-gray-400"
                      }`}
                    >
                      {s.label}
                    </p>
                  </div>
                ))}
              </div>
            </header>
            {order.trackingCode && (
              <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-blue-800 uppercase tracking-wide">
                      Código de Rastreio
                    </p>
                    <p className="text-sm sm:text-base font-mono font-bold text-blue-950">
                      {order.trackingCode}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        navigator.clipboard.writeText(order.trackingCode!)
                      }
                      className="px-3.5 py-2 rounded-xl bg-white border border-blue-200 text-blue-800 text-xs font-bold hover:bg-blue-100 transition cursor-pointer"
                    >
                      Copiar código
                    </button>
                    <a
                      href={`https://www.melhorrastreio.com.br/rastreio/${encodeURIComponent(order.trackingCode)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition"
                    >
                      Rastrear pedido
                    </a>
                  </div>
                </div>

                <p className="text-xs text-blue-900/80">
                  Para acompanhar o trajeto da entrega, clique em{" "}
                  <strong>Rastrear pedido</strong> ou copie o código acima e
                  consulte diretamente no site da transportadora (ou em{" "}
                  <strong>melhorrastreio.com.br</strong>).
                </p>
              </div>
            )}

            {/* ALERTA DE DADOS PARA ENVIO FORA DE FORTALEZA */}
            {isOutsideFortaleza && (
              <CustomerShippingAlertCard
                hasCpf={hasDocument}
                hasPhone={hasPhone}
                hasPassword={Boolean(order.user?.hasPassword)}
                onOpenModal={() => setIsProfileModalOpen(true)}
              />
            )}
            {!isPaid && (
              <button
                type="button"
                disabled={isResumingPayment}
                onClick={handleResumePayment}
                className="w-full py-3 bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-bold rounded-2xl text-sm transition cursor-pointer"
              >
                {isResumingPayment
                  ? "Abrindo checkout..."
                  : "Finalizar pagamento"}
              </button>
            )}

            {/* BLOCO PÓS-PAGAMENTO: ENVIO DE IMAGENS */}
            {paymentConfirmed ? (
              <section className="rounded-3xl border border-emerald-200 bg-emerald-50/60 p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    size={22}
                    className="shrink-0 text-emerald-600 mt-0.5"
                  />
                  <div>
                    <h2 className="text-base font-bold text-emerald-900">
                      Pagamento confirmado! Agora envie suas fotos/artes
                    </h2>
                    <p className="text-xs text-emerald-800 mt-0.5">
                      Escolha como prefere nos enviar os arquivos do pedido #
                      {shortCode}:
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-emerald-200 bg-white p-4 space-y-2">
                    <p className="text-sm font-bold text-gray-800 flex items-center gap-2">
                      <MessageCircle size={18} className="text-emerald-600" />
                      Enviar pelo WhatsApp
                    </p>
                    <p className="text-xs text-gray-500">
                      Mais rápido e prático para mandar direto do celular.
                    </p>
                    <a
                      href={whatsappFilesUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => handleChooseDeliveryMethod("WHATSAPP")}
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white transition ${
                        order.fileDeliveryMethod === "WHATSAPP"
                          ? "bg-emerald-700"
                          : "bg-emerald-600 hover:bg-emerald-700"
                      }`}
                    >
                      <MessageCircle size={15} />
                      {savingMethod
                        ? "Salvando..."
                        : order.fileDeliveryMethod === "WHATSAPP"
                          ? "Escolhido • Abrir WhatsApp"
                          : "Enviar por WhatsApp"}
                    </a>
                  </div>

                  <div className="rounded-2xl border border-pink-200 bg-white p-4 space-y-2">
                    <p className="text-sm font-bold text-gray-800 flex items-center gap-2">
                      <Mail size={18} className="text-primary" />
                      Enviar por E-mail
                    </p>
                    <p className="text-xs text-gray-500">
                      Ideal para enviar várias fotos sem perder qualidade.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          handleChooseDeliveryMethod("EMAIL");
                          handleOpenGmail();
                        }}
                        className="cursor-pointer inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-xs font-bold text-white transition hover:bg-primary/90"
                      >
                        <Mail size={15} /> Abrir E-mail
                      </button>

                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        className="inline-flex items-center justify-center rounded-xl border border-pink-200 px-3 py-2.5 text-xs font-bold text-primary hover:bg-pink-50 cursor-pointer"
                        title="Copiar e-mail"
                      >
                        <Copy size={15} />
                      </button>
                    </div>
                    {copiedEmail && (
                      <p className="text-[11px] font-semibold text-emerald-700">
                        E-mail copiado: {STORE_EMAIL}
                      </p>
                    )}
                  </div>
                </div>
              </section>
            ) : (
              <section className="rounded-3xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                <strong>Aguardando confirmação do pagamento.</strong> Assim que
                for confirmado, vamos liberar aqui as opções para enviar suas
                fotos por WhatsApp ou E-mail.
              </section>
            )}

            {/* Itens */}
            <section className="rounded-3xl border border-pink-100 bg-white p-6 space-y-3">
              <h2 className="flex items-center gap-2 text-base font-bold text-gray-800">
                <Package size={18} className="text-primary" /> Itens do Pedido
              </h2>
              <ul className="divide-y divide-pink-50">
                {(order.items ?? []).map((item, idx) => {
                  const qty = item.quantity ?? 1;
                  const title = item.product?.title || `Item ${idx + 1}`;
                  const lineTotal =
                    item.totalPrice ?? Number(item.unitPrice || 0) * qty;
                  return (
                    <li
                      key={item.id || `${title}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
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
            </section>

            {/* Entrega e Suporte */}
            <section className="rounded-3xl border border-pink-100 bg-white p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1 text-sm text-gray-700">
                <p className="flex items-center gap-2 font-bold text-gray-800">
                  <Truck size={18} className="text-primary" /> Entrega
                </p>
                <p>
                  {order.shippingServiceName ||
                    order.shippingMethod ||
                    "Retirada no ateliê"}{" "}
                  •{" "}
                  {Number(order.shippingPrice || 0) === 0
                    ? "Grátis"
                    : formatBRL(order.shippingPrice)}
                </p>
                {order.trackingCode && (
                  <p className="text-xs text-gray-500">
                    Rastreio: <strong>{order.trackingCode}</strong>
                  </p>
                )}
                <p className="font-bold text-primary pt-1">
                  Total: {formatBRL(order.totalAmount)}
                </p>
              </div>

              <a
                href={whatsappSupportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-700"
              >
                <MessageCircle size={18} />
                Falar no WhatsApp
              </a>
            </section>

            {/* Modal para completar CPF (document), telefone e senha */}
            <CompleteProfileModal
              isOpen={isProfileModalOpen}
              onClose={() => setIsProfileModalOpen(false)}
              initialDocument={order.user?.document}
              initialPhone={order.user?.phone}
              apiUrl={API_URL}
              token={authToken}
              onSaved={({ phone, document, hasPassword }) => {
                setOrder((prev) =>
                  prev
                    ? {
                        ...prev,
                        user: {
                          ...prev.user,
                          phone,
                          document,
                          hasPassword,
                        },
                      }
                    : prev,
                );
              }}
            />
          </>
        )}
      </div>
    </main>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession, signIn } from "next-auth/react";
import { useCart } from "@/src/app/contex/CartContext";

import {
  ArrowLeft,
  MapPin,
  ShoppingBag,
  Sparkles,
  CheckCircle2,
  Mail,
  Phone,
  AlertCircle,
  QrCode,
  CreditCard,
  ShieldCheck,
} from "lucide-react";
import AddressModal from "@/src/components/layout/AddressModal";
import { savePendingCheckout } from "@/src/lib/pendingCheckout";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333";
const WHATSAPP_MIMOZI = "5585997759542";
const EMAIL_OFICIAL = "contatomimozi.personalizados@gmail.com";
const LAST_CHECKOUT_LOCK_KEY = "mimozi_last_checkout_lock";

type CheckoutPaymentMethod = "PIX" | "CARD" | "PIX_DEPOSIT";

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session, status } = useSession();

  const {
    cart,
    getTotalValue,
    getTotalWithShipping,
    getTotalItems,
    selectedShipping,
    shippingOptions,
    selectShipping,
    clientAddress,
    structuredAddress,
    calculateByZipCode,
    clearCart,
  } = useCart();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);

  const [paymentMethod, setPaymentMethod] =
    useState<CheckoutPaymentMethod>("PIX");
  const [fileDeliveryMethod, setFileDeliveryMethod] = useState<
    "EMAIL" | "WHATSAPP"
  >("EMAIL");
  const [customerNotes, setCustomerNotes] = useState("");
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRedirectingHome, setIsRedirectingHome] = useState(false);

  const hasSyncedProfileRef = useRef(false);
  const isLeavingForPaymentRef = useRef(false);

  useEffect(() => {
    const backendToken = (session as any)?.backendToken;
    if (backendToken) {
      localStorage.setItem("@mimozi_token", backendToken);
    }

    const token = backendToken || localStorage.getItem("@mimozi_token");
    if (!token || selectedShipping || hasSyncedProfileRef.current) return;

    hasSyncedProfileRef.current = true;

    fetch(`${API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user?.zipCode) {
          calculateByZipCode(data.user.zipCode, {
            number: data.user.number || "",
            complement: data.user.complement || "",
          });
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  useEffect(() => {
    if (isLeavingForPaymentRef.current || isSubmitting) return;

    const lastLock = sessionStorage.getItem(LAST_CHECKOUT_LOCK_KEY);
    const hasActiveLock =
      Boolean(lastLock) && sessionStorage.getItem(lastLock!) === "1";

    if (cart.length === 0 || hasActiveLock) {
      setIsRedirectingHome(true);
      router.replace("/");
    }
  }, [cart.length, isSubmitting, router]);

  const subtotal = getTotalValue();
  const totalFinal = getTotalWithShipping();
  const totalItems = getTotalItems();

  const isLocalFortaleza =
    selectedShipping?.id === "pickup" ||
    Boolean(selectedShipping?.id?.includes("moto")) ||
    Boolean(selectedShipping?.name?.toLowerCase().includes("moto"));

  const produtoPermiteSinal = cart.some(
    (item: any) => item.requiresDeposit || item.id.includes("inauguracao"),
  );

  const podeUsarSinal50 = isLocalFortaleza && produtoPermiteSinal;
  const valorSinal = totalFinal * 0.5;

  useEffect(() => {
    if (paymentMethod === "PIX_DEPOSIT" && !podeUsarSinal50) {
      setPaymentMethod("PIX");
    }
  }, [paymentMethod, podeUsarSinal50]);

  const todosAceitamCartao = cart.every(
    (item: any) => item.acceptsCard !== false,
  );

  const temProducao30Unidades = cart.some((item: any) => {
    const un = item.totalUnidades
      ? item.totalUnidades * item.quantidade
      : item.detalhes?.includes("Conjunto")
        ? item.quantidade * 2
        : item.quantidade;
    return un >= 30;
  });

  const handleQuickRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsRegistering(true);
    const res = await signIn("quick-register", {
      name,
      email,
      phone,
      addressJson: structuredAddress ? JSON.stringify(structuredAddress) : "",
      redirect: false,
    });
    setIsRegistering(false);
    if (res?.error) {
      alert("Não foi possível concluir o cadastro rápido.");
    }
  };

  const handleConfirmOrder = async () => {
    if (isSubmitting) return;

    if (!session?.user) {
      alert("Faça login com Google ou preencha seus dados para continuar.");
      return;
    }

    if (!selectedShipping) {
      alert("Selecione uma opção de entrega ou retirada.");
      setIsAddressModalOpen(true);
      return;
    }

    if (selectedShipping.id !== "pickup" && !clientAddress) {
      alert("Informe o endereço completo para entrega.");
      setIsAddressModalOpen(true);
      return;
    }

    const rawShippingId = String(
      (selectedShipping as any)?.serviceId ?? selectedShipping?.id ?? "",
    );
    const matchedServiceId = rawShippingId.match(/\d+/)?.[0];
    const upperShippingName = String(
      selectedShipping?.name || "",
    ).toUpperCase();

    const resolvedServiceId = matchedServiceId
      ? Number(matchedServiceId)
      : upperShippingName.includes("PAC")
        ? 1
        : upperShippingName.includes("SEDEX")
          ? 2
          : null;

    const normalizedShippingMethod =
      selectedShipping.id === "pickup"
        ? "PICKUP"
        : resolvedServiceId
          ? `melhor-envio-${resolvedServiceId}`
          : selectedShipping.id;

    const shippingPayload = {
      ...selectedShipping,
      id: normalizedShippingMethod,
      serviceId: resolvedServiceId,
      shippingMethod: normalizedShippingMethod,
      shippingServiceName: selectedShipping.name,
      shippingPrice: selectedShipping.price,
    };

    const cartSnapshot = [...cart];

    setIsSubmitting(true);
    try {
      const token =
        (session as any)?.backendToken || localStorage.getItem("@mimozi_token");

      const res = await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          items: cartSnapshot.map((item: any) => ({
            id: item.id,
            productId: item.productId || item.id.split("-")[0] || item.id,
            titulo: item.titulo,
            precoUnitario: item.precoUnitario,
            quantidade: item.quantidade,
            detalhes: item.detalhes,
            totalUnidades: item.totalUnidades,
            insurance_value: Number(item.precoUnitario),
            format: item.format,
          })),
          shipping: shippingPayload,
          shippingMethod: normalizedShippingMethod,
          shippingServiceName: selectedShipping.name,
          shippingPrice: selectedShipping.price,
          address: structuredAddress,
          paymentMethod,
          fileDeliveryMethod,
          customerNotes: customerNotes.trim() || undefined,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.order?.id) {
        alert(data?.error || "Não foi possível registrar o pedido.");
        return;
      }

      const orderId: string = data.order.id;
      const orderCode = orderId.slice(0, 6).toUpperCase();

      const lockKey = `mimozi_checkout_lock_${orderId}`;
      sessionStorage.setItem(lockKey, "1");
      sessionStorage.setItem(LAST_CHECKOUT_LOCK_KEY, lockKey);

      const prefRes = await fetch(
        `${API_URL}/payments/mercadopago/preference`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ orderId }),
        },
      );

      const prefData = await prefRes.json().catch(() => ({}));

      if (!prefRes.ok || !prefData?.checkoutUrl) {
        console.error("Erro Mercado Pago:", prefRes.status, prefData);
        alert(
          prefData?.error ||
            `Erro ao gerar pagamento no Mercado Pago (HTTP ${prefRes.status}).`,
        );
        return;
      }

      savePendingCheckout({
        id: orderId,
        orderCode,
        checkoutUrl: prefData.checkoutUrl,
        createdAt: new Date().toISOString(),
        unread: true,
        message:
          "Você abriu o pagamento no Mercado Pago. Se não concluiu, retome por aqui sem duplicar o pedido.",
      });

      const listaItens = cartSnapshot
        .map(
          (i: any, idx) =>
            `${idx + 1}. *${i.titulo}* (${i.quantidade}x)\n   └ ${i.detalhes || "Padrão"} — R$ ${(i.precoUnitario * i.quantidade).toFixed(2).replace(".", ",")}`,
        )
        .join("\n");

      const textoPagamento =
        paymentMethod === "PIX_DEPOSIT"
          ? `Sinal 50% (R$ ${valorSinal.toFixed(2).replace(".", ",")}) para iniciar + 50% na entrega/retirada`
          : paymentMethod === "CARD"
            ? `Cartão à vista/parcelado (100% — R$ ${totalFinal.toFixed(2).replace(".", ",")})`
            : `Pix à vista (100% — R$ ${totalFinal.toFixed(2).replace(".", ",")})`;

      const msg = encodeURIComponent(
        `💖 *PEDIDO #${orderCode} - MIMOZI* 💖\n\n` +
          `👤 *Cliente:* ${session.user.name}\n` +
          `🛒 *Itens:*\n${listaItens}\n\n` +
          `🚚 *Recebimento:* ${selectedShipping.name} (${
            selectedShipping.price === 0
              ? "Grátis"
              : `R$ ${selectedShipping.price.toFixed(2).replace(".", ",")}`
          })\n` +
          (clientAddress && selectedShipping.id !== "pickup"
            ? `📍 *Endereço:* ${clientAddress}\n`
            : "") +
          `💳 *Pagamento:* ${textoPagamento}\n` +
          `💰 *Total:* R$ ${totalFinal.toFixed(2).replace(".", ",")}\n` +
          `📎 *Envio das artes:* ${
            fileDeliveryMethod === "EMAIL"
              ? EMAIL_OFICIAL
              : "Direto aqui no WhatsApp"
          }\n` +
          (customerNotes ? `📝 *Obs:* ${customerNotes}` : ""),
      );

      isLeavingForPaymentRef.current = true;
      clearCart();
      window.open(`https://wa.me/${WHATSAPP_MIMOZI}?text=${msg}`, "_blank");
      window.location.href = prefData.checkoutUrl;
    } catch {
      alert("Erro de conexão com o servidor.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (cart.length === 0 || isRedirectingHome) {
    return (
      <div className="min-h-screen bg-rose-50/30 flex items-center justify-center p-6 font-fredoka">
        <div className="bg-white border border-pink-100 rounded-3xl p-6 text-center max-w-sm w-full space-y-2 shadow-sm">
          <p className="text-sm font-bold text-gray-800">
            Redirecionando para a página inicial...
          </p>
          <p className="text-xs text-gray-500">
            Seu aviso de pagamento fica disponível no ícone acima do seu nome.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-rose-50/30 py-8 px-4 font-fredoka">
      <div className="max-w-5xl mx-auto space-y-6">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 text-sm font-bold text-gray-600 hover:text-primary cursor-pointer"
        >
          <ArrowLeft size={16} /> Voltar
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* COLUNA ESQUERDA */}
          <div className="lg:col-span-2 space-y-5">
            {/* 1. IDENTIFICAÇÃO */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 space-y-4">
              <h2 className="text-lg font-bold text-gray-800">1. Seus Dados</h2>

              {status === "loading" ? (
                <p className="text-sm text-gray-400">Verificando conta...</p>
              ) : session?.user ? (
                <div className="flex items-center justify-between bg-emerald-50/70 border border-emerald-200 p-3.5 rounded-2xl">
                  <div>
                    <p className="font-bold text-gray-800 text-sm">
                      {session.user.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {session.user.email}
                    </p>
                  </div>
                  <CheckCircle2 className="text-emerald-600" size={20} />
                </div>
              ) : (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => signIn("google")}
                    className="w-full py-2.5 border border-gray-300 rounded-xl font-bold text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    Entrar com Google
                  </button>

                  <form onSubmit={handleQuickRegister} className="space-y-3">
                    <input
                      type="text"
                      required
                      placeholder="Nome completo *"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="email"
                        required
                        placeholder="E-mail *"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm"
                      />
                      <input
                        type="tel"
                        required
                        placeholder="WhatsApp (DDD + Número) *"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isRegistering}
                      className="w-full py-2.5 bg-primary text-white font-bold rounded-xl text-sm hover:bg-primary/90 disabled:opacity-50 cursor-pointer"
                    >
                      {isRegistering ? "Criando cadastro..." : "Continuar"}
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* 2. ENTREGA OU RETIRADA */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                  <MapPin size={18} className="text-primary" /> 2. Entrega ou
                  Retirada
                </h2>
                <button
                  type="button"
                  onClick={() => setIsAddressModalOpen(true)}
                  className="text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  {clientAddress ? "Alterar endereço" : "Calcular frete / CEP"}
                </button>
              </div>

              {clientAddress && (
                <p className="text-xs text-gray-600 bg-pink-50/60 p-3 rounded-xl border border-pink-100">
                  📍 {clientAddress}
                </p>
              )}

              {shippingOptions.length > 0 ? (
                <div className="space-y-2">
                  {shippingOptions.map((opt) => {
                    const active = selectedShipping?.id === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => selectShipping(opt)}
                        className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between transition cursor-pointer ${
                          active
                            ? "border-primary bg-pink-50/70"
                            : "border-gray-200 hover:bg-gray-50"
                        }`}
                      >
                        <div>
                          <p className="text-sm font-bold text-gray-800">
                            {opt.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {opt.deliveryTime}
                          </p>
                        </div>
                        <span className="text-sm font-bold text-primary">
                          {opt.price === 0
                            ? "Grátis"
                            : `R$ ${opt.price.toFixed(2).replace(".", ",")}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAddressModalOpen(true)}
                  className="w-full py-3 border border-dashed border-primary/50 text-primary font-bold text-xs rounded-2xl hover:bg-pink-50/50 cursor-pointer"
                >
                  Informar CEP ou escolher Retirada no Ateliê
                </button>
              )}
            </div>

            {/* 3. PAGAMENTO & ENVIO DAS ARTES */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 space-y-5">
              <h2 className="text-lg font-bold text-gray-800">
                3. Pagamento e Envio das Fotos
              </h2>

              <div
                className={`grid gap-3 ${
                  podeUsarSinal50 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setPaymentMethod("PIX")}
                  className={`p-3.5 rounded-2xl border flex items-center justify-center gap-2 font-bold text-sm cursor-pointer ${
                    paymentMethod === "PIX"
                      ? "border-primary bg-pink-50 text-primary"
                      : "border-gray-200 text-gray-600"
                  }`}
                >
                  <QrCode size={18} /> Pix (100%)
                </button>

                <button
                  type="button"
                  disabled={!todosAceitamCartao}
                  onClick={() => setPaymentMethod("CARD")}
                  className={`p-3.5 rounded-2xl border flex items-center justify-center gap-2 font-bold text-sm disabled:opacity-40 cursor-pointer ${
                    paymentMethod === "CARD"
                      ? "border-primary bg-pink-50 text-primary"
                      : "border-gray-200 text-gray-600"
                  }`}
                >
                  <CreditCard size={18} /> Cartão
                </button>

                {podeUsarSinal50 && (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("PIX_DEPOSIT")}
                    className={`p-3.5 rounded-2xl border flex items-center justify-center gap-2 font-bold text-sm cursor-pointer ${
                      paymentMethod === "PIX_DEPOSIT"
                        ? "border-primary bg-pink-50 text-primary"
                        : "border-gray-200 text-gray-600"
                    }`}
                  >
                    <ShieldCheck size={18} /> Sinal 50%
                  </button>
                )}
              </div>

              {!todosAceitamCartao && (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 p-2.5 rounded-xl flex items-center gap-1.5">
                  <AlertCircle size={14} /> Um ou mais itens do carrinho aceitam
                  apenas Pix.
                </p>
              )}

              {produtoPermiteSinal && !isLocalFortaleza && selectedShipping && (
                <p className="text-xs text-gray-500 bg-gray-50 border border-gray-200 p-2.5 rounded-xl">
                  Para envios fora de Fortaleza, o pagamento é integral (100%)
                  via Pix ou Cartão.
                </p>
              )}

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase text-gray-600">
                  Por onde deseja enviar suas fotos?
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFileDeliveryMethod("EMAIL")}
                    className={`p-3 rounded-2xl border flex items-center justify-center gap-2 font-bold text-xs cursor-pointer ${
                      fileDeliveryMethod === "EMAIL"
                        ? "border-primary bg-pink-50 text-primary"
                        : "border-gray-200 text-gray-600"
                    }`}
                  >
                    <Mail size={15} /> E-mail (Alta Qualidade)
                  </button>

                  <button
                    type="button"
                    onClick={() => setFileDeliveryMethod("WHATSAPP")}
                    className={`p-3 rounded-2xl border flex items-center justify-center gap-2 font-bold text-xs cursor-pointer ${
                      fileDeliveryMethod === "WHATSAPP"
                        ? "border-primary bg-pink-50 text-primary"
                        : "border-gray-200 text-gray-600"
                    }`}
                  >
                    <Phone size={15} /> WhatsApp
                  </button>
                </div>
                <div className="flex py-3 px-3 w-full bg-primary/30 border border-primary/50 rounded-2xl font-fredoka">
                  <span className=" text-xs font-bold">
                    Arquivo em PDF nos trás melhor qualidade nas imagens.
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
                  Observações do Pedido (opcional)
                </label>
                <textarea
                  rows={2}
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="Ex: Tema da festa, frase na polaroid, melhor horário..."
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm"
                />
              </div>
            </div>
          </div>

          {/* COLUNA DIREITA: RESUMO */}
          <div className="space-y-4">
            <div className="bg-white p-6 rounded-3xl border border-pink-100 space-y-4 sticky top-6">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <ShoppingBag size={18} className="text-primary" /> Resumo (
                {totalItems} un)
              </h2>

              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div
                    key={`${item.id}-${item.detalhes}`}
                    className="flex justify-between text-xs border-b border-gray-100 pb-2"
                  >
                    <div>
                      <p className="font-bold text-gray-800">
                        {item.quantidade}x {item.titulo}
                      </p>
                      {item.detalhes && (
                        <p className="text-gray-500">{item.detalhes}</p>
                      )}
                    </div>
                    <span className="font-bold text-gray-700">
                      R${" "}
                      {(item.precoUnitario * item.quantidade)
                        .toFixed(2)
                        .replace(".", ",")}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 text-sm pt-2 border-t border-gray-100">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>R$ {subtotal.toFixed(2).replace(".", ",")}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Entrega</span>
                  <span>
                    {selectedShipping
                      ? selectedShipping.price === 0
                        ? "Grátis"
                        : `R$ ${selectedShipping.price.toFixed(2).replace(".", ",")}`
                      : "A calcular"}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-100">
                  <span>Total</span>
                  <span className="text-primary">
                    R$ {totalFinal.toFixed(2).replace(".", ",")}
                  </span>
                </div>
              </div>

              {paymentMethod === "PIX_DEPOSIT" && podeUsarSinal50 && (
                <div className="p-3 rounded-2xl bg-pink-50 border border-pink-200 text-xs text-pink-900 space-y-1">
                  <p className="font-bold flex items-center gap-1">
                    <Sparkles size={14} className="text-primary" /> Sinal de 50%
                    para iniciar: R$ {valorSinal.toFixed(2).replace(".", ",")}
                  </p>
                  <p className="text-[11px] text-pink-700">
                    Os outros 50% são pagos na entrega/retirada em Fortaleza.
                  </p>
                </div>
              )}

              {temProducao30Unidades && (
                <p className="text-[11px] text-gray-500 bg-gray-50 p-2.5 rounded-xl">
                  ⏳ Pedidos a partir de 30 unidades possuem prazo especial de
                  produção combinado no WhatsApp.
                </p>
              )}

              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmOrder}
                className="w-full py-3.5 bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-bold rounded-2xl text-sm shadow-sm transition cursor-pointer"
              >
                {isSubmitting
                  ? "Registrando pedido..."
                  : "Confirmar e Ir para Pagamento"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <AddressModal
        isOpen={isAddressModalOpen}
        onClose={() => setIsAddressModalOpen(false)}
      />
    </div>
  );
}

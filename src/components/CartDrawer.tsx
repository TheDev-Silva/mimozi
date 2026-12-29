"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/src/app/contex/CartContext";

import {
  ShoppingBag,
  Trash2,
  Send,
  Plus,
  Minus,
  Sparkles,
  Mail,
  Phone,
  ArrowRight,
  AlertCircle,
  MapPin,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet";

const WHATSAPP_MIMOZI = "5585997759542";
const EMAIL_OFICIAL = "contatomimozi.personalizados@gmail.com";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333";

export function CartDrawer() {
  const router = useRouter();
  const {
    cart,
    addToCart,
    removeFromCart,
    clearCart,
    getTotalValue,
    getTotalWithShipping,
    getTotalItems,
    shippingOptions,
    selectedShipping,
    isCalculatingShipping,
    clientAddress,
    calculateByLocation,
    selectShipping,
  } = useCart();

  const [metodoEnvio, setMetodoEnvio] = useState<"email" | "whatsapp">("email");
  const [whatsappCliente, setWhatsappCliente] = useState("");
  const [open, setOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const totalItems = getTotalItems();
  const totalValue = getTotalValue();
  const totalFinal = getTotalWithShipping();

  // Função auxiliar para calcular quantas peças físicas reais saem do estoque
  const getUnidadesFisicas = (item: any) => {
    if (item.totalUnidades) return item.totalUnidades * item.quantidade;
    if (item.detalhes?.includes("Conjunto")) return item.quantidade * 2;
    return item.quantidade;
  };

  // Verifica regras especiais no carrinho
  const temSinal50 = cart.some(
    (item: any) => item.requiresDeposit || item.id.includes("inauguracao"),
  );
  const temProducao30Unidades = cart.some(
    (item: any) => getUnidadesFisicas(item) >= 30,
  );

  // Agrupa o consumo de estoque por produto real (caso tenha Quadrado e Redondo do mesmo ID)
  const resumoEstoquePorProduto = React.useMemo(() => {
    const map = new Map<
      string,
      { titulo: string; stockTotal: number; saindo: number }
    >();

    cart.forEach((item: any) => {
      const rawId = String(item.productId || item.id || "");
      const realId = item.productId || rawId.split("-")[0] || rawId;
      const rawTitle = String(item.titulo || item.title || "Item Mimozi");
      const saindo = getUnidadesFisicas(item);
      const current = map.get(realId);

      if (current) {
        current.saindo += saindo;
      } else {
        map.set(realId, {
          titulo: rawTitle.split(" (")[0].split(" — ")[0],
          stockTotal: Number(item.stock ?? 0),
          saindo,
        });
      }
    });

    return Array.from(map.entries()).map(([id, data]) => ({
      id,
      ...data,
      disponivel: data.stockTotal - data.saindo,
    }));
  }, [cart]);

  const temEstoqueInsuficiente = resumoEstoquePorProduto.some(
    (p) => p.stockTotal > 0 && p.disponivel < 0,
  );

  const handleAlterarQuantidade = (item: any, delta: number) => {
    if (item.quantidade + delta <= 0) {
      removeFromCart(item.id);
    } else {
      addToCart({
        ...item,
        quantidade: delta,
      });
    }
  };

  const darBaixaNoEstoque = async (): Promise<boolean> => {
    const payloadItems = resumoEstoquePorProduto.map((p) => ({
      productId: p.id,
      quantity: p.saindo,
    }));

    const res = await fetch(`${API_URL}/products/decrement-stock`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: payloadItems }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      alert(errData.error || "Ops! Algum item ficou sem estoque suficiente.");
      return false;
    }

    return true;
  };

  const handleFinalizarPedidoWhatsApp = async () => {
    if (temEstoqueInsuficiente || isProcessing) return;

    setIsProcessing(true);
    try {
      // 1. Primeiro dá baixa no estoque na API
      const estoqueOk = await darBaixaNoEstoque();
      if (!estoqueOk) return; // Interrompe aqui se não houver estoque

      // 2. Monta a mensagem consolidada do WhatsApp
      const listaItensTexto = cart
        .map(
          (item, idx) =>
            `${idx + 1}. *${item.titulo}* (${item.quantidade}x)\n` +
            `   └ Detalhes: ${item.detalhes || "Padrão"}\n` +
            `   └ Subtotal: R$ ${(item.precoUnitario * item.quantidade).toFixed(2).replace(".", ",")}`,
        )
        .join("\n\n");

      const textoEnvioFotos =
        metodoEnvio === "email"
          ? `📧 *Envio dos Arquivos:* O cliente optou por enviar em ALTA QUALIDADE (preferência PDF) para ${EMAIL_OFICIAL}.`
          : `📱 *Envio dos Arquivos:* O cliente enviará diretamente por aqui no WhatsApp (preferência PDF).`;

      const textoFrete = selectedShipping
        ? `🚚 *Entrega:* ${selectedShipping.name} (${
            selectedShipping.price === 0
              ? "Grátis"
              : `R$ ${selectedShipping.price.toFixed(2).replace(".", ",")}`
          })\n`
        : `🚚 *Entrega:* A combinar\n`;

      const mensagem = encodeURIComponent(
        `💖 *PEDIDO CONSOLIDADO - CARRINHO MIMOZI* 💖\n\n` +
          `🛒 *RESUMO DOS ITENS:*\n${listaItensTexto}\n\n` +
          `📦 *Subtotal:* R$ ${totalValue.toFixed(2).replace(".", ",")}\n` +
          textoFrete +
          `💰 *VALOR TOTAL DO PEDIDO:* R$ ${totalFinal.toFixed(2).replace(".", ",")}\n` +
          (temSinal50
            ? `💳 *Observação:* Pedido contém item com sinal de 50% para iniciar a produção.\n`
            : "") +
          (temProducao30Unidades
            ? `⏳ *Prazo:* Ciente dos 5 dias para produção em pedidos a partir de 30 unidades.\n`
            : "") +
          `\n${textoEnvioFotos}\n` +
          (whatsappCliente
            ? `\n📞 *WhatsApp do Cliente:* ${whatsappCliente}`
            : ""),
      );

      // 3. Abre o WhatsApp e limpa o carrinho
      window.open(
        `https://wa.me/${WHATSAPP_MIMOZI}?text=${mensagem}`,
        "_blank",
      );
      clearCart();
      setOpen(false);
    } catch (error) {
      console.error("Erro ao processar pedido:", error);
      alert("Erro de conexão ao verificar estoque. Tente novamente.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFinalizarPedidoSite = () => {
    if (temEstoqueInsuficiente) return;
    setOpen(false);
    router.push("/checkout");
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {/* GATILHO NO HEADER */}
      <SheetTrigger
        render={
          <button
            type="button"
            className="relative p-2.5 bg-primary/10 hover:bg-primary/20 text-primary rounded-full transition-all cursor-pointer font-fredoka"
            aria-label="Abrir Carrinho"
          >
            <ShoppingBag size={22} />
            {totalItems > 0 && (
              <span className="absolute -top-1 -right-1 bg-primary text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow-sm animate-bounce">
                {totalItems}
              </span>
            )}
          </button>
        }
      />

      {/* CONTEÚDO LATERAL */}
      <SheetContent className="w-full sm:max-w-md flex flex-col justify-between font-fredoka bg-white">
        <SheetHeader className="border-b border-gray-100 pb-4">
          <SheetTitle className="flex items-center gap-2 text-xl font-bold text-gray-800">
            <ShoppingBag className="text-primary" size={22} />
            <span className="font-fredoka">Meu Pacotinho Mimozi</span>
          </SheetTitle>
        </SheetHeader>

        {/* LISTA DE ITENS */}
        <div className="flex-1 overflow-y-auto py-4 pl-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-gray-400 space-y-3 py-12">
              <ShoppingBag size={48} className="opacity-20" />
              <p className="text-sm font-medium">
                Seu carrinho ainda está vazio.
              </p>
              <p className="text-xs max-w-55">
                Adicione moldes do catálogo ou aproveite nossas ofertas
                especiais!
              </p>
            </div>
          ) : (
            cart.map((item: any) => (
              <div
                key={item.id + (item.detalhes || "")}
                className="flex gap-3 bg-rose-50/40 border border-rose-100 p-3 rounded-2xl items-center"
              >
                {(item.imagem || item.image) && (
                  <img
                    src={item.imagem || item.image}
                    alt={item.titulo || item.title || "Produto"}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 object-contain rounded-xl bg-white border border-gray-100 p-1 shrink-0"
                  />
                )}

                <div className="flex-1 min-w-0">
                  <span className="inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-primary/10 text-primary mb-1">
                    {item.tipo === "campanha"
                      ? "Campanha & Evento"
                      : item.tipo === "combo"
                        ? "Oferta Especial"
                        : "Molde Catálogo"}
                  </span>
                  <h4 className="text-sm font-bold text-gray-800 truncate">
                    {item.titulo || item.title}
                  </h4>
                  {item.detalhes && (
                    <p className="text-[11px] text-gray-500 truncate">
                      {item.detalhes}
                    </p>
                  )}
                  <p className="text-sm font-bold text-primary mt-1">
                    R${" "}
                    {(
                      Number(item.precoUnitario ?? item.price ?? 0) *
                      Number(item.quantidade ?? 1)
                    )
                      .toFixed(2)
                      .replace(".", ",")}
                  </p>
                </div>

                {/* CONTROLES DE QUANTIDADE E REMOÇÃO */}
                <div className="flex flex-col items-end gap-2">
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.id)}
                    className="text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
                    title="Remover item"
                  >
                    <Trash2 size={15} />
                  </button>

                  <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-lg px-1.5 py-0.5">
                    <button
                      type="button"
                      onClick={() => handleAlterarQuantidade(item, -1)}
                      className="text-gray-600 hover:text-primary p-0.5 cursor-pointer"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="text-xs font-bold w-4 text-center">
                      {item.quantidade}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAlterarQuantidade(item, 1)}
                      className="text-gray-600 hover:text-primary p-0.5 cursor-pointer"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* RODAPÉ DE FECHAMENTO */}
        {/* SEÇÃO DE FRETE / RETIRADA */}
        {cart.length > 0 && (
          <div className="border-t border-gray-100 pt-3 space-y-2.5 pl-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                <MapPin size={14} className="text-primary" />
                Entrega ou Retirada
              </span>
              <button
                type="button"
                onClick={calculateByLocation}
                disabled={isCalculatingShipping}
                className="text-xs font-semibold text-primary pr-1 hover:underline cursor-pointer disabled:opacity-50"
              >
                {isCalculatingShipping
                  ? "Calculando..."
                  : "Usar minha localização"}
              </button>
            </div>

            {clientAddress && (
              <p className="text-[11px] text-gray-500">
                Local detectado: <strong>{clientAddress}</strong>
              </p>
            )}

            {/* Opções de Frete */}
            {shippingOptions.length > 0 && (
              <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                {shippingOptions.map((opt) => (
                  <label
                    key={opt.id}
                    className={`flex items-center justify-between p-2 rounded-xl border text-xs cursor-pointer transition-all ${
                      selectedShipping?.id === opt.id
                        ? "border-primary bg-rose-50/70"
                        : "border-gray-100 hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="cart-shipping"
                        checked={selectedShipping?.id === opt.id}
                        onChange={() => selectShipping(opt)}
                        className="accent-primary"
                      />
                      <div>
                        <p className="font-semibold text-gray-800">
                          {opt.name}
                        </p>
                        <p className="text-[10px] text-gray-500">
                          {opt.deliveryTime}
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-gray-800">
                      {opt.price === 0
                        ? "Grátis"
                        : `R$ ${opt.price.toFixed(2).replace(".", ",")}`}
                    </span>
                  </label>
                ))}
              </div>
            )}

            {/* RESUMO DE VALORES */}
            <div className="bg-gray-50 p-3 rounded-2xl space-y-1 text-xs">
              <div className="flex justify-between text-gray-500">
                <span>
                  Subtotal ({totalItems} {totalItems === 1 ? "item" : "itens"})
                </span>
                <span>R$ {totalValue.toFixed(2).replace(".", ",")}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Frete</span>
                <span>
                  {selectedShipping
                    ? selectedShipping.price === 0
                      ? "Grátis"
                      : `R$ ${selectedShipping.price.toFixed(2).replace(".", ",")}`
                    : "A calcular"}
                </span>
              </div>
              <div className="flex justify-between font-bold text-sm text-gray-800 pt-1.5 border-t border-gray-200">
                <span>Total</span>
                <span className="text-primary">
                  R$ {totalFinal.toFixed(2).replace(".", ",")}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full pt-2">
                <button
                  type="button"
                  onClick={handleFinalizarPedidoWhatsApp}
                  disabled={temEstoqueInsuficiente || isProcessing}
                  className="flex-1 w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-bold text-sm transition shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>
                    {isProcessing ? "Processando..." : "WhatsApp Mimozi"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleFinalizarPedidoSite}
                  disabled={temEstoqueInsuficiente || isProcessing}
                  className="flex-1 py-3 px-4 rounded-xl bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-bold text-sm transition shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Finalizar no Site</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

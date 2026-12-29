"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Store,
  Bike,
  Truck,
  Clock,
  ShieldCheck,
  MapPin,
  Sparkles,
  MessageCircle,
  CheckCircle2,
} from "lucide-react";
import AddressModal from "@/src/components/layout/AddressModal";
import { useCart } from "@/src/app/contex/CartContext";

const WHATSAPP_MIMOZI = "5585997759542";

export default function EntregasPage() {
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const { clientAddress, selectedShipping } = useCart();

  const whatsappUrl = `https://wa.me/${WHATSAPP_MIMOZI}?text=${encodeURIComponent(
    "Olá! Tenho uma dúvida sobre entregas e retiradas da Mimozi 💖",
  )}`;

  return (
    <div className="min-h-screen bg-rose-50/30 py-8 px-4 font-fredoka">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Navegação superior */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-bold text-gray-600 hover:text-primary transition"
          >
            <ArrowLeft size={16} /> Voltar para a loja
          </Link>

          <button
            type="button"
            onClick={() => setIsAddressModalOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-bold bg-white border border-pink-200 text-primary px-3.5 py-2 rounded-full hover:bg-pink-50 transition cursor-pointer"
          >
            <MapPin size={14} />
            {clientAddress ? "Alterar meu CEP" : "Simular meu frete"}
          </button>
        </div>

        {/* Cabeçalho */}
        <div className="bg-white rounded-3xl border border-pink-100 p-6 sm:p-8 space-y-3 shadow-xs">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary bg-pink-50 px-3 py-1 rounded-full">
            <Sparkles size={13} /> Guia de Recebimento
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">
            Como funcionam nossas Entregas e Retiradas
          </h1>
          <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
            Todos os nossos produtos são personalizados artesanalmente com muito
            carinho. Veja abaixo as modalidades disponíveis para você receber o
            seu pedido com total segurança e transparência.
          </p>

          {selectedShipping && (
            <div className="mt-3 p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-emerald-900 font-medium flex items-center gap-1.5">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                Opção selecionada atualmente:{" "}
                <strong>{selectedShipping.name}</strong> (
                {selectedShipping.price === 0
                  ? "Grátis"
                  : `em média ${(selectedShipping.price - 2.5).toFixed(2).replace(".", ",")} á R$ ${selectedShipping.price.toFixed(2).replace(".", ",")}`}
                )
              </span>
              <button
                type="button"
                onClick={() => setIsAddressModalOpen(true)}
                className="font-bold text-emerald-700 underline cursor-pointer"
              >
                Trocar
              </button>
            </div>
          )}
        </div>

        {/* 3 Modalidades principais */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* 1. Retirada no Ateliê */}
          <div className="bg-white rounded-3xl border border-pink-100 p-6 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-pink-50 text-primary flex items-center justify-center">
                <Store size={22} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-gray-800">
                  Retirada no Ateliê
                </h2>
                <span className="text-xs font-bold bg-emerald-100 text-emerald-700 px-2.5 py-0.5 rounded-full">
                  Grátis
                </span>
              </div>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Retire pessoalmente no nosso ponto de atendimento em{" "}
                <strong>Fortaleza - CE</strong> sem custo de frete.
              </p>
            </div>

            <ul className="text-xs text-gray-500 space-y-1.5 pt-3 border-t border-gray-100">
              <li>• Agendamento de dia e horário via WhatsApp</li>
              <li>• Pode enviar Uber Flash / 99 Entrega para retirar</li>
              <li>• Ideal para pedidos urgentes ou itens exclusivos</li>
            </ul>
          </div>

          {/* 2. Entrega Local Fortaleza */}
          <div className="bg-white rounded-3xl border border-pink-100 p-6 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-pink-50 text-primary flex items-center justify-center">
                <Bike size={22} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-gray-800">
                  Entrega Local (Moto)
                </h2>
                <span className="text-xs font-bold bg-pink-100 text-primary px-2.5 py-0.5 rounded-full">
                  Fortaleza
                </span>
              </div>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Para endereços em <strong>Fortaleza</strong>, enviamos via
                motoboy / aplicativo de entrega no mesmo dia em que a produção
                for concluída.
              </p>
            </div>

            <ul className="text-xs text-gray-500 space-y-1.5 pt-3 border-t border-gray-100">
              <li>• Valor calculado automaticamente pela distância (km)</li>
              <li>• Avisamos no WhatsApp antes do envio sair</li>
              <li>• Acompanhamento em tempo real da corrida</li>
            </ul>
          </div>

          {/* 3. Envio Nacional */}
          <div className="bg-white rounded-3xl border border-pink-100 p-6 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-pink-50 text-primary flex items-center justify-center">
                <Truck size={22} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-gray-800">
                  Todo o Brasil
                </h2>
                <span className="text-xs font-bold bg-blue-50 text-blue-700 px-2.5 py-0.5 rounded-full">
                  Correios / Transp.
                </span>
              </div>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Enviamos para outras cidades e estados via{" "}
                <strong>Melhor Envio</strong> (Correios e transportadoras
                parceiras) com código de rastreio.
              </p>
            </div>

            <ul className="text-xs text-gray-500 space-y-1.5 pt-3 border-t border-gray-100">
              <li>• Embalagem reforçada para proteger seus personalizados</li>
              <li>
                • Prazo = tempo de produção + dias úteis da transportadora
              </li>
              <li>• Rastreamento enviado assim que postado</li>
            </ul>
          </div>
        </div>

        {/* Prazos de Produção e Regras Importantes */}
        <div className="bg-white rounded-3xl border border-pink-100 p-6 sm:p-8 space-y-5">
          <h2 className="text-lg sm:text-xl font-bold text-gray-800 flex items-center gap-2">
            <Clock size={20} className="text-primary" /> Prazos de Produção e
            Regras Importantes
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm text-gray-600">
            <div className="p-4 rounded-2xl bg-rose-50/50 border border-pink-100 space-y-1">
              <p className="font-bold text-gray-800">
                1. Quando começa a produção?
              </p>
              <p>
                A contagem do prazo inicia após a confirmação do pagamento (ou
                do sinal de 50%, quando aplicável) e o envio das fotos/artes
                pelo cliente.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50/50 border border-pink-100 space-y-1">
              <p className="font-bold text-gray-800">
                2. Pedidos acima de 30 unidades
              </p>
              <p>
                Lembrancinhas, eventos e pedidos a partir de 30 unidades têm
                prazo especial de produção alinhado diretamente no WhatsApp.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50/50 border border-pink-100 space-y-1">
              <p className="font-bold text-gray-800">
                3. Itens exclusivos para Retirada
              </p>
              <p>
                Alguns produtos delicados ou promocionais possuem sinalização de{" "}
                <strong>apenas Retirada</strong>. Quando estiverem no carrinho,
                o sistema seleciona automaticamente a retirada gratuita.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50/50 border border-pink-100 space-y-1">
              <p className="font-bold text-gray-800">
                4. Conferência do endereço
              </p>
              <p>
                Certifique-se de preencher rua, número e complemento corretos
                antes de finalizar. Em entregas por motoboy, é necessário haver
                alguém no local para receber.
              </p>
            </div>
          </div>
        </div>

        {/* Rodapé de ação */}
        <div className="bg-white rounded-3xl border border-pink-100 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <ShieldCheck size={20} />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-800">
                Ficou com alguma dúvida sobre seu endereço ou prazo?
              </p>
              <p className="text-xs text-gray-500">
                Fale direto com a gente antes de fechar o pedido.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setIsAddressModalOpen(true)}
              className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl border border-primary text-primary font-bold text-xs hover:bg-pink-50 transition cursor-pointer"
            >
              Calcular Frete
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-white font-bold text-xs hover:bg-primary/90 transition"
            >
              <MessageCircle size={15} /> Chamar no WhatsApp
            </a>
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

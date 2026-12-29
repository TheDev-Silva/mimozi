"use client";

import React from "react";
import { MapPin, ShieldCheck, Truck, Clock } from "lucide-react";
import Link from "next/link";

export function LocalDeliveryBadge() {
  return (
    <div className="w-full max-w-8xl mx-auto px-8 md:px-18 my-6 font-fredoka">
      <div className="bg-linear-to-r from-pink-50 via-purple-50 to-pink-50 border border-pink-200/60 rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Ícone e Título principal */}
          <div className="flex items-center gap-4 text-center md:text-left">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 shadow-inner border border-r-gray-300">
              <MapPin size={26} />
            </div>
            <div className="">
              <div className="w-full flex items-center justify-center md:justify-start gap-2">
                <span className="px-2.5 py-0.5 bg-primary text-white rounded-full text-[10px] font-bold uppercase tracking-wider">
                  Exclusivo Fortaleza
                </span>
                <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                  <ShieldCheck size={14} /> Produção Segura
                </span>
              </div>
              <h3 className="text-lg font-bold text-gray-800 mt-1">
                Entregas locais ativas e retirada facilitada
              </h3>
              <p className="text-xs text-gray-600 mt-0.5">
                Para garantir total segurança e agilidade, atendemos com entrega
                combinada e retirada na região de Fortaleza.
              </p>
            </div>
          </div>

          {/* Cidades e Bairros atendidos (Tags rápidas) */}
          <div className="flex flex-wrap items-center justify-center md:justify-end gap-2 max-w-md">
            <span className="px-3 py-1 bg-white text-gray-700 rounded-xl text-xs font-semibold border border-gray-200 shadow-2xs">
              📍 Fortaleza (Todos os Bairros)
            </span>
            {/*   <span className="px-3 py-1 bg-white text-gray-700 rounded-xl text-xs font-semibold border border-gray-200 shadow-2xs">
              📍 Maracanaú
            </span>
            <span className="px-3 py-1 bg-white text-gray-700 rounded-xl text-xs font-semibold border border-gray-200 shadow-2xs">
              📍 Maranguape
            </span> */}
          </div>
        </div>

        {/* Faixa inferior com o argumento de confiança sobre o sinal */}
        <div className="mt-5 pt-4 border-t border-pink-100 flex flex-col sm:flex-row items-center justify-between text-xs text-gray-500 gap-2">
          <div className="flex items-center gap-1.5">
            <Truck size={14} className="text-primary" />
            <span>
              Consulte taxa fixa de entrega para o seu bairro direto no WhatsApp
              ao fechar o pedido.
            </span>
          </div>
          {/*   <div className="flex items-center gap-1.5 font-medium text-gray-600">
            <Clock size={14} className="text-amber-600" />
            <span>
              Sinal de 50% apenas para validação e início da arte personalizada.
            </span>
          </div> */}
          <Link
            href={"/entregas"}
            className="flex min-w-40 px-4 py-2.5 rounded-full bg-primary justify-center items-center"
          >
            <span className="text-white uppercase">Saiba Mais</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

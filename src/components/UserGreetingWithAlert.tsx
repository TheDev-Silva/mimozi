"use client";

import React, { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import {
  getPendingCheckout,
  markCheckoutAlertRead,
  clearPendingCheckout,
  type PendingCheckoutAlert,
} from "@/src/lib/pendingCheckout";

export function UserGreetingWithAlert({ userName }: { userName: string }) {
  const [alert, setAlert] = useState<PendingCheckoutAlert | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const sync = () => setAlert(getPendingCheckout());
    sync();
    window.addEventListener("mimozi:checkout-alert", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("mimozi:checkout-alert", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next && alert?.unread) {
      markCheckoutAlertRead();
      setAlert(getPendingCheckout());
    }
  };

  return (
    <div className="relative inline-flex flex-col items-start">
      {/* Ícone de alerta em cima do "Olá, Usuário" */}
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Avisos do pedido"
        className="relative -mb-1 inline-flex items-center gap-1 text-xs text-gray-600 hover:text-primary transition cursor-pointer"
      >
        <Bell size={15} />
        {alert?.unread && (
          <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
        )}
      </button>

      <span className="text-sm font-semibold text-gray-800">
        Olá, {userName}
      </span>

      {open && (
        <div className="absolute top-full left-0 mt-2 w-72 rounded-2xl bg-white border border-pink-100 shadow-xl p-3.5 z-50 space-y-2.5">
          {alert ? (
            <>
              <p className="text-xs font-bold text-gray-800">
                Pagamento pendente{" "}
                {alert.orderCode ? `#${alert.orderCode}` : ""}
              </p>
              <p className="text-xs text-gray-600 leading-relaxed">
                {alert.message}
              </p>
              <div className="flex gap-2 pt-1">
                {alert.checkoutUrl && (
                  <a
                    href={alert.checkoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 text-center py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90 transition"
                  >
                    Retomar pagamento
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    clearPendingCheckout();
                    setAlert(null);
                    setOpen(false);
                  }}
                  className="px-3 py-2 rounded-xl bg-gray-100 text-gray-700 text-xs font-bold hover:bg-gray-200 transition cursor-pointer"
                >
                  Dispensar
                </button>
              </div>
            </>
          ) : (
            <p className="text-xs text-gray-500">
              Nenhum aviso pendente no momento.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

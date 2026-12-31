"use client";

import { Bell, LogOut, LucideUser, MapPin, Menu, X } from "lucide-react";
import React, { useEffect, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { MumoziLogo } from "../MimoziLogo";
import { CartDrawer } from "../CartDrawer";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import { useCart } from "@/src/app/contex/CartContext";
import AddressModal from "./AddressModal";
import AuthModal from "./AuthModal";
import Link from "next/link";
import {
  clearPendingCheckout,
  getPendingCheckout,
  markCheckoutAlertRead,
  type PendingCheckoutAlert,
} from "@/src/lib/pendingCheckout";

interface HeaderProps {
  fixed?: boolean;
}

export function Header({ fixed = true }: HeaderProps) {
  const { data: session, status } = useSession();
  const user = session?.user;
  const { clientAddress, clientZipCode, isScrolled } = useCart();

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [pendingAlert, setPendingAlert] = useState<PendingCheckoutAlert | null>(
    null,
  );
  const [isAlertOpen, setIsAlertOpen] = useState(false);

  useEffect(() => {
    const syncAlert = () => setPendingAlert(getPendingCheckout());
    syncAlert();

    window.addEventListener("mimozi:checkout-alert", syncAlert);
    window.addEventListener("storage", syncAlert);
    return () => {
      window.removeEventListener("mimozi:checkout-alert", syncAlert);
      window.removeEventListener("storage", syncAlert);
    };
  }, []);

  async function handleLogout() {
    localStorage.removeItem("mimozi_client_name");
    localStorage.removeItem("@mimozi_token");
    setIsMobileMenuOpen(false);
    setIsAlertOpen(false);
    await signOut({ redirect: false });
  }

  function handleToggleAlert(e: React.MouseEvent) {
    e.stopPropagation();
    const next = !isAlertOpen;
    setIsAlertOpen(next);
    if (next && pendingAlert?.unread) {
      markCheckoutAlertRead();
      setPendingAlert(getPendingCheckout());
    }
  }

  function handleDismissAlert() {
    clearPendingCheckout();
    setPendingAlert(null);
    setIsAlertOpen(false);
  }

  const firstName = user?.name?.split(" ")[0] || "";
  const isAdmin =
    (
      (session?.user as { role?: string } | undefined)?.role || ""
    ).toUpperCase() === "ADMIN";

  function handleAccountClick() {
    if (status === "loading") return;
    setIsAuthModalOpen(true);
  }

  return (
    <>
      <header
        className={`${fixed ? "fixed top-0 left-0" : "relative"} w-full z-50 transition-all duration-500 font-fredoka ${
          fixed && isScrolled
            ? "min-h-20 backdrop-blur-md shadow-xs"
            : "min-h-22 border-b border-primary/10"
        }`}
      >
        {fixed && (
          <div
            className={`absolute inset-0 bg-linear-to-tr from-secondary to-secondary/20 pointer-events-none ${
              isScrolled ? "opacity-85" : "opacity-0"
            } transition-opacity duration-500`}
          />
        )}

        <div
          className={`relative z-10 flex w-full items-center justify-between px-4 md:px-16 transition-all duration-500 ${
            fixed && isScrolled ? "py-3" : "py-4"
          }`}
        >
          {/* 1. ESQUERDA: LOGO */}
          <div className="shrink-0">
            <MumoziLogo />
          </div>

          {/* 2. DIREITA: AÇÕES (ENDEREÇO + USUÁRIO + CARRINHO + MENU MOBILE) */}
          <div className="flex items-center gap-2 sm:gap-4">
            {/* BOTÃO RÁPIDO DE ENDEREÇO NO DESKTOP */}
            <button
              type="button"
              onClick={() => setIsAddressModalOpen(true)}
              className="hidden lg:flex items-center gap-2 px-3.5 py-2 rounded-full bg-pink-50/80 hover:bg-pink-100/80 border border-pink-200/70 text-left transition cursor-pointer max-w-57.5"
            >
              <MapPin size={16} className="text-primary shrink-0" />
              <div className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-wide text-gray-500">
                  Entrega / Frete
                </span>
                <span className="block text-xs font-bold text-gray-800 truncate">
                  {clientAddress || "Informar CEP ou Rua"}
                </span>
              </div>
            </button>

            {/* HOVER CARD DE CONTA NO DESKTOP (>= md) */}
            <div className="hidden md:block relative">
              {/* SININHO ACIMA DO "OLÁ, USUÁRIO" */}
              {pendingAlert && (
                <div className="absolute -top-3.5 left-12 z-30">
                  <button
                    type="button"
                    onClick={handleToggleAlert}
                    aria-label="Avisos de pagamento pendente"
                    className="relative inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 text-amber-700 border border-amber-300 shadow-xs hover:bg-amber-200 transition cursor-pointer"
                  >
                    <Bell size={13} />
                    {pendingAlert.unread && (
                      <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white animate-pulse" />
                    )}
                  </button>

                  {isAlertOpen && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute right-0 top-8 w-72 rounded-2xl bg-white border border-amber-200 shadow-xl p-3.5 z-50 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-amber-900">
                          Pagamento pendente{" "}
                          {pendingAlert.orderCode
                            ? `#${pendingAlert.orderCode}`
                            : ""}
                        </p>
                        <button
                          type="button"
                          onClick={() => setIsAlertOpen(false)}
                          className="text-gray-400 hover:text-gray-600 cursor-pointer"
                          aria-label="Fechar aviso"
                        >
                          <X size={14} />
                        </button>
                      </div>
                      <p className="text-xs text-gray-600 leading-relaxed">
                        {pendingAlert.message}
                      </p>
                      <div className="flex gap-2 pt-1">
                        {pendingAlert.checkoutUrl && (
                          <a
                            href={pendingAlert.checkoutUrl}
                            className="flex-1 text-center py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90 transition"
                          >
                            Retomar pagamento
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={handleDismissAlert}
                          className="px-3 py-2 rounded-xl bg-gray-100 text-gray-700 text-xs font-bold hover:bg-gray-200 transition cursor-pointer"
                        >
                          Dispensar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <HoverCard>
                <HoverCardTrigger>
                  <button
                    type="button"
                    onClick={handleAccountClick}
                    className="flex items-center gap-3 pr-2 cursor-pointer text-left"
                  >
                    {user?.image ? (
                      <img
                        src={user.image}
                        alt={user.name || "Avatar"}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover border border-primary/30"
                      />
                    ) : (
                      <div className="flex p-2 rounded-full bg-primary/10 items-center justify-center w-10 h-10">
                        <LucideUser size={22} color="#F10071" />
                      </div>
                    )}

                    <div className="flex flex-col hover:text-primary transition-colors">
                      <span className="text-xs tracking-wide text-gray-600">
                        {user
                          ? `Olá, ${firstName.toLocaleUpperCase()}`
                          : "Bem-vindo(a)"}
                      </span>
                      <span className="font-bold text-black text-sm">
                        {user ? "Minha Conta" : "Entrar / Cadastrar"}
                      </span>
                    </div>
                  </button>
                </HoverCardTrigger>

                <HoverCardContent className="w-72 font-fredoka">
                  <div className="w-full flex flex-col gap-3">
                    <div className="flex w-full gap-3 items-center">
                      {user?.image ? (
                        <img
                          src={user.image}
                          alt={user.name || "Avatar"}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-full object-cover border border-primary"
                        />
                      ) : (
                        <div className="flex p-2 rounded-full bg-primary/10 items-center justify-center w-10 h-10">
                          <LucideUser size={22} color="#F10071" />
                        </div>
                      )}

                      <div className="min-w-0 text-left">
                        <p className="text-sm font-bold text-gray-800 truncate">
                          Olá, {user?.name || "visitante"}!
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {user?.email || "Entre com Google ou cadastro rápido"}
                        </p>
                      </div>
                    </div>

                    {clientAddress && (
                      <p className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-2.5 py-1.5">
                        📍 {clientAddress}
                      </p>
                    )}

                    {user ? (
                      <div className="space-y-2">
                        {isAdmin ? (
                          <Link
                            href="/dashboard-admin"
                            className="flex w-full py-2 bg-pink-50 hover:bg-pink-100 text-primary border border-pink-200 rounded-full text-xs font-bold transition cursor-pointer items-center justify-center"
                          >
                            Painel Admin
                          </Link>
                        ) : (
                          <>
                            <Link
                              href="/meus-pedidos"
                              className="flex w-full py-2 bg-primary hover:bg-primary/90 text-white rounded-full text-xs font-bold transition cursor-pointer items-center justify-center gap-1.5"
                            >
                              Meus Pedidos
                            </Link>

                            <button
                              type="button"
                              onClick={() => setIsAddressModalOpen(true)}
                              className="w-full py-2 bg-pink-50 hover:bg-pink-100 text-primary border border-pink-200 rounded-full text-xs font-bold transition cursor-pointer"
                            >
                              📍{" "}
                              {clientAddress
                                ? "Alterar Endereço / Frete"
                                : "Definir Endereço / Frete"}
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex items-center justify-center gap-2 cursor-pointer w-full bg-gray-100 hover:bg-red-50 text-gray-700 hover:text-red-600 rounded-full py-2 text-xs font-bold transition"
                        >
                          <LogOut size={14} /> Sair da conta
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={() => setIsAuthModalOpen(true)}
                          className="flex cursor-pointer w-full bg-primary hover:bg-primary/90 rounded-full py-2.5 items-center justify-center text-white text-sm font-bold transition"
                        >
                          Entrar ou Cadastrar
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsAddressModalOpen(true)}
                          className="w-full py-2 bg-gray-50 hover:bg-pink-50 text-gray-600 hover:text-primary rounded-full text-xs font-bold transition cursor-pointer"
                        >
                          📍 Simular frete antes de entrar
                        </button>
                      </div>
                    )}
                  </div>
                </HoverCardContent>
              </HoverCard>
            </div>

            {/* CARRINHO */}
            <CartDrawer />

            {/* BOTÃO HAMBÚRGUER (APENAS MOBILE < md) */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-label={isMobileMenuOpen ? "Fechar menu" : "Abrir menu"}
              className="relative flex md:hidden items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition cursor-pointer"
            >
              {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
              {pendingAlert?.unread && !isMobileMenuOpen && (
                <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white animate-pulse" />
              )}
            </button>
          </div>
        </div>

        {/* DRAWER / PAINEL MOBILE EXPANSÍVEL */}
        {isMobileMenuOpen && (
          <div className="md:hidden relative z-20 bg-white/95 backdrop-blur-md border-b border-pink-100 px-5 py-5 shadow-lg space-y-4 animate-in slide-in-from-top-2 duration-200">
            {pendingAlert && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 space-y-2">
                <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                  <Bell size={14} className="text-amber-700" />
                  Pagamento pendente{" "}
                  {pendingAlert.orderCode ? `#${pendingAlert.orderCode}` : ""}
                </p>
                <p className="text-xs text-amber-800 leading-relaxed">
                  {pendingAlert.message}
                </p>
                <div className="flex gap-2">
                  {pendingAlert.checkoutUrl && (
                    <a
                      href={pendingAlert.checkoutUrl}
                      className="flex-1 text-center py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90 transition"
                    >
                      Retomar pagamento
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleDismissAlert}
                    className="px-3 py-2 rounded-xl bg-white border border-amber-200 text-amber-900 text-xs font-bold hover:bg-amber-100 transition cursor-pointer"
                  >
                    Dispensar
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center gap-3 p-3 rounded-2xl bg-pink-50/70 border border-pink-100">
              {user?.image ? (
                <img
                  src={user.image}
                  alt={user.name || "Avatar"}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-full object-cover border border-primary"
                />
              ) : (
                <div className="flex rounded-full bg-primary/15 items-center justify-center w-11 h-11 shrink-0">
                  <LucideUser size={22} color="#F10071" />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-gray-800 truncate">
                  {user ? `Olá, ${user.name}` : "Bem-vindo(a) à Mimozi!"}
                </p>
                <p className="text-xs text-gray-500 truncate">
                  {user?.email || "Entre para acompanhar seus pedidos"}
                </p>
                {clientAddress && (
                  <p className="text-[11px] font-semibold text-emerald-700 truncate mt-0.5">
                    📍 {clientAddress}
                  </p>
                )}
              </div>
            </div>

            <nav className="flex flex-col space-y-1">
              <a
                href="#hero"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-xl text-sm font-bold text-gray-700 hover:bg-pink-50 hover:text-primary transition"
              >
                Início
              </a>
              <a
                href="#catalogo"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-xl text-sm font-bold text-gray-700 hover:bg-pink-50 hover:text-primary transition"
              >
                Catálogo de Produtos
              </a>
            </nav>

            {user && isAdmin && (
              <Link
                href="/dashboard-admin"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-center w-full py-2.5 rounded-full bg-primary text-white font-bold text-sm hover:bg-primary/90 transition"
              >
                Painel Admin
              </Link>
            )}

            {user && !isAdmin && (
              <Link
                href="/meus-pedidos"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-center w-full py-2.5 rounded-full bg-primary text-white font-bold text-sm hover:bg-primary/90 transition"
              >
                Meus Pedidos
              </Link>
            )}

            <div className="pt-3 border-t border-gray-100 space-y-2">
              {!user && (
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    setIsAuthModalOpen(true);
                  }}
                  className="w-full py-3 rounded-full bg-primary text-white font-bold text-sm hover:bg-primary/90 transition shadow-xs cursor-pointer"
                >
                  Entrar ou Cadastrar
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setIsAddressModalOpen(true);
                }}
                className="w-full py-2.5 rounded-full bg-pink-50 text-primary border border-pink-200 font-bold text-sm hover:bg-pink-100 transition cursor-pointer"
              >
                📍{" "}
                {clientAddress || clientZipCode
                  ? "Alterar Endereço / Frete"
                  : "Definir Endereço / Frete"}
              </button>

              {user && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center justify-center gap-2 w-full py-2.5 rounded-full bg-red-50 text-red-600 font-bold text-sm hover:bg-red-100 transition cursor-pointer"
                >
                  <LogOut size={16} /> Sair da conta
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* 1º PRIORIDADE: LOGIN GOOGLE + CADASTRO RÁPIDO */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onOpenAddressModal={() => setIsAddressModalOpen(true)}
      />

      {/* 2º PRIORIDADE: ENDEREÇO (CEP / RUA / GPS) + FRETE */}
      <AddressModal
        isOpen={isAddressModalOpen}
        onClose={() => setIsAddressModalOpen(false)}
      />
    </>
  );
}

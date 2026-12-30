"use client";

import React, { useState } from "react";
import { X, LogOut, MapPin, Eye, EyeOff } from "lucide-react";
import { signIn, signOut, useSession } from "next-auth/react";
import { useCart } from "@/src/app/contex/CartContext";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAddressModal?: () => void;
}

export default function AuthModal({
  isOpen,
  onClose,
  onOpenAddressModal,
}: AuthModalProps) {
  const { data: session } = useSession();
  const { clientAddress, calculateByZipCode } = useCart();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [zipInput, setZipInput] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  if (!isOpen) return null;

  const handleGoogleLogin = () => {
    signIn("google", { callbackUrl: window.location.href });
  };

  const handleQuickRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthError("");

    if (password.length < 6) {
      setAuthError("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    if (password !== confirmPassword) {
      setAuthError("As senhas não coincidem.");
      return;
    }

    setAuthLoading(true);

    try {
      const cleanZip = zipInput.replace(/\D/g, "");

      const result = await signIn("quick-register", {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || "",
        password,
        redirect: false,
      });

      if (result?.error) {
        throw new Error(
          result.error === "CredentialsSignin"
            ? "Não foi possível concluir o cadastro. Verifique os dados."
            : result.error,
        );
      }

      if (cleanZip.length === 8) {
        await calculateByZipCode(cleanZip);
      }

      setPassword("");
      setConfirmPassword("");
      onClose();
    } catch (err: any) {
      setAuthError(err?.message || "Não foi possível entrar agora.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    localStorage.removeItem("mimozi_client_name");
    localStorage.removeItem("@mimozi_token");
    await signOut({ callbackUrl: window.location.href });
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 font-fredoka">
      <div className="relative bg-white max-w-md w-full p-6 rounded-3xl shadow-xl border border-pink-100 space-y-5 max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-4 right-4 p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
        >
          <X size={18} />
        </button>

        {session?.user ? (
          /* ================= ESTADO AUTENTICADO ================= */
          <div className="space-y-4">
            <div className="text-center space-y-1">
              <span className="inline-block px-3 py-1 bg-pink-50 text-primary rounded-full text-xs font-bold">
                🌸 Minha Conta Mimozi
              </span>
              <h3 className="text-xl font-bold text-gray-800">
                Olá, {session.user.name || "Cliente"}!
              </h3>
              <p className="text-xs text-gray-500">{session.user.email}</p>
            </div>

            <div className="p-4 rounded-2xl bg-pink-50/50 border border-pink-100 space-y-3">
              <p className="text-xs font-bold uppercase text-gray-700 flex items-center gap-1.5">
                <MapPin size={14} className="text-primary" />
                Endereço de Entrega
              </p>

              <p className="text-xs text-gray-600">
                {clientAddress || "Nenhum endereço configurado ainda."}
              </p>

              {onOpenAddressModal && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAddressModal();
                  }}
                  className="w-full py-2.5 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl text-xs transition cursor-pointer"
                >
                  {clientAddress ? "Alterar Endereço" : "Informar Endereço"}
                </button>
              )}
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 font-bold rounded-xl text-xs transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut size={14} />
                Sair da Conta
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        ) : (
          /* ================= ESTADO NÃO AUTENTICADO ================= */
          <>
            <div className="text-center space-y-1">
              <span className="inline-block px-3 py-1 bg-pink-50 text-primary rounded-full text-xs font-bold">
                🌸 Minha Conta Mimozi
              </span>
              <h3 className="text-xl font-bold text-gray-800">
                Entre com Google ou faça seu cadastro rápido
              </h3>
              <p className="text-xs text-gray-500">
                Seus pedidos e dados ficam salvos automaticamente.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full py-3 px-4 rounded-full border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-bold text-sm flex items-center justify-center gap-3 transition shadow-xs cursor-pointer"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>Continuar com Google</span>
            </button>

            <div className="relative flex items-center justify-center gap-3">
              <div className="border-t border-gray-200 flex-1" />
              <span className="text-[11px] font-bold uppercase text-gray-400 whitespace-nowrap">
                ou cadastro rápido
              </span>
              <div className="border-t border-gray-200 flex-1" />
            </div>

            <form onSubmit={handleQuickRegister} className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
                  Seu Nome *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Maria Clara"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-800 focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
                  Seu E-mail *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Ex: maria@email.com"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-800 focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
                    Senha *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mín. 6 caracteres"
                      className="w-full pl-4 pr-10 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-800 focus:outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Ocultar senha" : "Ver senha"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
                    Confirmar Senha *
                  </label>
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repita a senha"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-800 focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
                    WhatsApp (opcional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(85) 99999-9999"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-800 focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-gray-600 mb-1">
                    CEP (opcional)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={9}
                    value={zipInput}
                    onChange={(e) =>
                      setZipInput(
                        e.target.value
                          .replace(/\D/g, "")
                          .replace(/^(\d{5})(\d)/, "$1-$2"),
                      )
                    }
                    placeholder="60000-000"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-800 focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {authError && (
                <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl p-2.5 text-center">
                  {authError}
                </p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-sm transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="flex-1 py-3 bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-bold rounded-xl text-sm transition shadow-sm cursor-pointer"
                >
                  {authLoading ? "Entrando..." : "Continuar"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

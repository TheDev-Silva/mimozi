"use client";

import React, { useEffect, useState } from "react";
import { HelpCircle, ShieldAlert, CheckCircle2, X } from "lucide-react";

interface CompleteProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPhone?: string | null;
  initialDocument?: string | null;
  initialCpf?: string | null;
  apiUrl: string;
  token: string | null;
  onSaved?: (data: { phone: string; document: string }) => void;
}

function onlyDigits(v: string) {
  return v.replace(/\D/g, "");
}

function formatCpf(v: string) {
  const d = onlyDigits(v).slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

function formatPhone(v: string) {
  const d = onlyDigits(v).slice(0, 11);
  if (d.length <= 10) {
    return d.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{4})(\d)/, "$1-$2");
  }
  return d.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d)/, "$1-$2");
}

export function CustomerShippingAlertCard({
  hasCpf,
  hasPhone,
  onOpenModal,
}: {
  hasCpf: boolean;
  hasPhone: boolean;
  onOpenModal: () => void;
}) {
  const [showHelp, setShowHelp] = useState(false);

  if (hasCpf && hasPhone) return null;

  const missing: string[] = [];
  if (!hasCpf) missing.push("CPF");
  if (!hasPhone) missing.push("telefone");

  const buttonLabel =
    !hasCpf && !hasPhone
      ? "Incluir CPF e telefone"
      : !hasCpf
        ? "Incluir CPF"
        : "Incluir telefone";

  return (
    <div className="rounded-3xl border border-amber-200 bg-amber-50/80 p-4 space-y-3 font-fredoka">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="text-amber-600 shrink-0 mt-0.5" size={20} />
          <div>
            <p className="text-sm font-bold text-amber-950">
              Complete seus dados para envio da mercadoria
            </p>
            <p className="text-xs text-amber-800 mt-0.5">
              Pendente: <strong>{missing.join(" e ")}</strong>.
            </p>
          </div>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowHelp((prev) => !prev)}
            aria-label="Por que precisamos desses dados?"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-amber-700 border border-amber-200 hover:bg-amber-100 cursor-pointer"
          >
            <HelpCircle size={15} />
          </button>

          {showHelp && (
            <div className="absolute right-0 top-9 z-30 w-72 rounded-2xl border border-amber-200 bg-white p-3 text-[11px] leading-relaxed text-gray-600 shadow-lg">
              <p className="font-bold text-gray-800 mb-1">
                Para que servem esses campos?
              </p>
              <ul className="space-y-1 list-disc pl-4">
                <li>
                  <strong>CPF:</strong> exigido pela transportadora/Correios na
                  etiqueta e retirada.
                </li>
                <li>
                  <strong>Telefone:</strong> contato rápido sobre entrega ou
                  retirada.
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenModal}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary/90 transition cursor-pointer"
      >
        {buttonLabel}
      </button>
    </div>
  );
}

export function CompleteProfileModal({
  isOpen,
  onClose,
  initialPhone,
  initialDocument,
  initialCpf,
  apiUrl,
  token,
  onSaved,
}: CompleteProfileModalProps) {
  const seedDocument = initialDocument ?? initialCpf ?? "";
  const [documentValue, setDocumentValue] = useState(formatCpf(seedDocument));
  const [phone, setPhone] = useState(formatPhone(initialPhone || ""));
  const [hasExistingCpf, setHasExistingCpf] = useState(
    onlyDigits(seedDocument).length === 11,
  );
  const [checkingProfile, setCheckingProfile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const currentDoc = initialDocument ?? initialCpf ?? "";
    const currentPhone = initialPhone || "";
    const alreadyHasCpf = onlyDigits(currentDoc).length === 11;

    setDocumentValue(formatCpf(currentDoc));
    setPhone(formatPhone(currentPhone));
    setHasExistingCpf(alreadyHasCpf);
    setError("");
    setSuccess(false);

    // Confere no backend se já existe CPF/telefone salvo caso não tenha vindo nas props
    if (token && (!alreadyHasCpf || onlyDigits(currentPhone).length < 10)) {
      let active = true;
      setCheckingProfile(true);

      fetch(`${apiUrl}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!active || !data?.user) return;

          const backendDoc = data.user.document ?? data.user.cpf ?? "";
          const backendPhone = data.user.phone ?? "";

          if (onlyDigits(backendDoc).length === 11) {
            setDocumentValue(formatCpf(backendDoc));
            setHasExistingCpf(true);
          }

          if (onlyDigits(backendPhone).length >= 10 && !currentPhone) {
            setPhone(formatPhone(backendPhone));
          }
        })
        .catch(() => {})
        .finally(() => {
          if (active) setCheckingProfile(false);
        });

      return () => {
        active = false;
      };
    }
  }, [isOpen, initialDocument, initialCpf, initialPhone, apiUrl, token]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess(false);

    const cleanDocument = onlyDigits(documentValue);
    const cleanPhone = onlyDigits(phone);

    if (cleanDocument.length !== 11) {
      setError("Informe um CPF válido com 11 dígitos.");
      return;
    }
    if (cleanPhone.length < 10) {
      setError("Informe um telefone com DDD.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${apiUrl}/users/me/shipping-profile`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          document: cleanDocument,
          phone: cleanPhone,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Não foi possível salvar seus dados.");
        return;
      }

      setHasExistingCpf(true);
      setSuccess(true);
      onSaved?.({
        phone: cleanPhone,
        document: cleanDocument,
      });
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 700);
    } catch {
      setError("Erro de conexão ao salvar seus dados.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 font-fredoka">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl border border-pink-100 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-800">Dados para envio</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-full p-1.5 text-gray-400 hover:bg-gray-100 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-gray-700">
                CPF do destinatário *
              </label>
              {hasExistingCpf && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  <CheckCircle2 size={12} /> Já cadastrado
                </span>
              )}
            </div>
            <input
              type="text"
              inputMode="numeric"
              value={documentValue}
              disabled={checkingProfile}
              onChange={(e) => setDocumentValue(formatCpf(e.target.value))}
              placeholder={
                checkingProfile ? "Verificando CPF..." : "000.000.000-00"
              }
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none disabled:bg-gray-50"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Telefone / WhatsApp *
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={phone}
              disabled={checkingProfile}
              onChange={(e) => setPhone(formatPhone(e.target.value))}
              placeholder="(85) 99999-9999"
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none disabled:bg-gray-50"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">
              {error}
            </p>
          )}

          {success && (
            <p className="flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700">
              <CheckCircle2 size={15} /> Dados salvos com sucesso!
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || checkingProfile}
              className="rounded-full bg-primary px-5 py-2 text-xs font-bold text-white hover:bg-primary/90 disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Salvando..." : "Salvar dados"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

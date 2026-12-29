"use client";

import React, { useEffect, useRef, useState } from "react";
import { X, MapPin, Navigation, Search } from "lucide-react";
import { useSession } from "next-auth/react";
import { useCart } from "@/src/app/contex/CartContext";

interface AddressModalProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333"
).replace(/\/+$/, "");

export default function AddressModal({ isOpen, onClose }: AddressModalProps) {
  const { data: session } = useSession();
  const {
    clientAddress,
    clientZipCode,
    structuredAddress,
    shippingError,
    isCalculatingShipping,
    calculateByZipCode,
    calculateByStreet,
    calculateByLocation,
  } = useCart();

  const [mode, setMode] = useState<"zip" | "street">("zip");
  const [zipInput, setZipInput] = useState("");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [complement, setComplement] = useState("");
  const [city, setCity] = useState("Fortaleza");
  const [stateUf, setStateUf] = useState("CE");
  const [statusMessage, setStatusMessage] = useState("");

  // Flag para disparar o PATCH apenas quando o usuário solicitar um cálculo no modal
  const shouldSyncRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    setStatusMessage("");

    const rawZip = structuredAddress?.zipCode || clientZipCode || "";
    setZipInput(rawZip.replace(/\D/g, "").replace(/^(\d{5})(\d)/, "$1-$2"));

    setStreet(structuredAddress?.street || "");
    setNumber(
      structuredAddress?.number ||
        localStorage.getItem("@mimozi_client_number") ||
        "",
    );
    setNeighborhood(structuredAddress?.neighborhood || "");
    setComplement(
      structuredAddress?.complement ||
        localStorage.getItem("@mimozi_client_complement") ||
        "",
    );
    setCity(structuredAddress?.city || "Fortaleza");
    setStateUf(structuredAddress?.state || "CE");
  }, [isOpen, structuredAddress, clientZipCode]);

  // Assim que o CartContext atualizar o structuredAddress (CEP, Rua ou GPS), salva no perfil autenticado
  useEffect(() => {
    if (!shouldSyncRef.current || !structuredAddress) return;
    shouldSyncRef.current = false;

    const syncAddressToBackend = async () => {
      const sessionToken =
        (session as { accessToken?: string; token?: string } | null)
          ?.accessToken ||
        (session as { accessToken?: string; token?: string } | null)?.token;

      const token =
        (typeof window !== "undefined"
          ? localStorage.getItem("@mimozi_token")
          : null) || sessionToken;

      if (!token) {
        console.warn(
          "Usuário não autenticado: endereço salvo apenas localmente.",
        );
        return;
      }

      const lat = Number(structuredAddress.lat);
      const lng = Number(structuredAddress.lng);
      const hasCoords =
        structuredAddress.lat !== undefined &&
        structuredAddress.lat !== null &&
        structuredAddress.lng !== undefined &&
        structuredAddress.lng !== null &&
        Number.isFinite(lat) &&
        Number.isFinite(lng);

      const payload = {
        zipCode:
          (structuredAddress.zipCode || zipInput).replace(/\D/g, "") || null,
        street: structuredAddress.street || street.trim() || null,
        number:
          structuredAddress.number ||
          number.trim() ||
          localStorage.getItem("@mimozi_client_number") ||
          null,
        complement:
          structuredAddress.complement ||
          complement.trim() ||
          localStorage.getItem("@mimozi_client_complement") ||
          null,
        neighborhood:
          structuredAddress.neighborhood || neighborhood.trim() || null,
        city: structuredAddress.city || city.trim() || "Fortaleza",
        state: (
          structuredAddress.state ||
          stateUf.trim() ||
          "CE"
        ).toUpperCase(),
        ...(hasCoords ? { lat, lng } : {}),
      };

      try {
        const res = await fetch(`${API_URL}/auth/address`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          console.error(
            "Erro ao salvar endereço no backend:",
            res.status,
            errData,
          );
        }
      } catch (err) {
        console.error("Falha ao sincronizar endereço com o perfil:", err);
      }
    };

    syncAddressToBackend();
  }, [
    structuredAddress,
    session,
    zipInput,
    street,
    number,
    complement,
    neighborhood,
    city,
    stateUf,
  ]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatusMessage("");

    if (mode === "zip" && zipInput.replace(/\D/g, "").length !== 8) {
      setStatusMessage("Por favor, informe um CEP válido com 8 dígitos.");
      return;
    }

    if (mode === "street" && !street.trim()) {
      setStatusMessage(
        "Por favor, informe o nome da rua para calcular o frete.",
      );
      return;
    }

    if (number.trim()) {
      localStorage.setItem("@mimozi_client_number", number.trim());
    }
    if (complement.trim()) {
      localStorage.setItem("@mimozi_client_complement", complement.trim());
    }

    shouldSyncRef.current = true;

    if (mode === "zip") {
      await calculateByZipCode(zipInput, {
        number: number.trim(),
        complement: complement.trim(),
      });
    } else {
      await calculateByStreet({
        street: street.trim(),
        number: number.trim(),
        neighborhood: neighborhood.trim(),
        complement: complement.trim(),
        city: city.trim() || "Fortaleza",
        state: stateUf.trim().toUpperCase() || "CE",
      });
    }

    setStatusMessage("Endereço atualizado e frete recalculado.");
  };

  const handleGpsClick = () => {
    setStatusMessage("");
    shouldSyncRef.current = true;
    calculateByLocation();
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 font-fredoka">
      <div className="relative bg-white max-w-md w-full p-6 rounded-3xl shadow-xl border border-pink-100 space-y-4 max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={() => onClose?.()}
          aria-label="Fechar"
          className="absolute top-4 right-4 p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="text-center space-y-1">
          <span className="inline-block px-3 py-1 bg-pink-50 text-primary rounded-full text-xs font-bold">
            📍 Entrega e Frete
          </span>
          <h3 className="text-xl font-bold text-gray-800">
            Onde você quer receber?
          </h3>
          <p className="text-xs text-gray-500">
            Busque pelo CEP ou pelo nome da rua se não souber o CEP.
          </p>
        </div>

        {clientAddress && (
          <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
            {clientAddress}
          </p>
        )}

        <div className="flex items-center justify-between gap-2 bg-gray-100 p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => setMode("zip")}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
              mode === "zip"
                ? "bg-white text-primary shadow-xs"
                : "text-gray-600 hover:text-gray-800"
            }`}
          >
            Buscar por CEP
          </button>
          <button
            type="button"
            onClick={() => setMode("street")}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
              mode === "street"
                ? "bg-white text-primary shadow-xs"
                : "text-gray-600 hover:text-gray-800"
            }`}
          >
            Buscar por Rua
          </button>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleGpsClick}
            disabled={isCalculatingShipping}
            className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
          >
            <Navigation size={12} />
            Usar minha localização atual (GPS)
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-4 rounded-2xl bg-pink-50/50 border border-pink-100 space-y-3"
        >
          {mode === "zip" ? (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                  CEP *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={9}
                  required
                  value={zipInput}
                  onChange={(e) =>
                    setZipInput(
                      e.target.value
                        .replace(/\D/g, "")
                        .replace(/^(\d{5})(\d)/, "$1-$2"),
                    )
                  }
                  placeholder="60000-000"
                  className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm bg-white text-gray-800 focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                  Número
                </label>
                <input
                  type="text"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  placeholder="Ex: 123"
                  className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm bg-white text-gray-800 focus:outline-none focus:border-primary"
                />
              </div>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                  Rua / Avenida *
                </label>
                <input
                  type="text"
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="Ex: Av. Beira Mar"
                  className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm bg-white text-gray-800 focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                    Número
                  </label>
                  <input
                    type="text"
                    value={number}
                    onChange={(e) => setNumber(e.target.value)}
                    placeholder="Ex: 123"
                    className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm bg-white text-gray-800 focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                    Bairro
                  </label>
                  <input
                    type="text"
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    placeholder="Ex: Meireles"
                    className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm bg-white text-gray-800 focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2">
                  <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                    Cidade
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Fortaleza"
                    className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm bg-white text-gray-800 focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                    UF
                  </label>
                  <input
                    type="text"
                    maxLength={2}
                    value={stateUf}
                    onChange={(e) => setStateUf(e.target.value.toUpperCase())}
                    placeholder="CE"
                    className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm bg-white text-gray-800 focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-[11px] font-bold font-fredoka uppercase text-gray-600 mb-1">
              Complemento / Referência{" "}
              <span className="text-[10px] text-primary capitalize">
                ( * Observação: Essa informação é opcional )
              </span>
            </label>
            <input
              type="text"
              value={complement}
              onChange={(e) => setComplement(e.target.value)}
              placeholder="Apto, bloco, ponto de referência..."
              className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm bg-white text-gray-800 focus:outline-none focus:border-primary"
            />
          </div>

          {shippingError && (
            <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl p-2 text-center">
              {shippingError}
            </p>
          )}

          {statusMessage && !shippingError && (
            <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-2 text-center">
              {statusMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isCalculatingShipping}
            className="w-full py-2.5 bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-bold rounded-xl text-sm transition shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {mode === "street" ? <Search size={15} /> : <MapPin size={15} />}
            {isCalculatingShipping
              ? "Calculando frete..."
              : "Salvar Endereço e Calcular Frete"}
          </button>
        </form>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={() => onClose?.()}
            className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}

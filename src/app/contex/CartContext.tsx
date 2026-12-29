"use client";

import { calculateShipping } from "@/src/actions/shipping";
import React, { createContext, useContext, useState, useEffect } from "react";

export interface CartItem {
  id: string;
  productId?: string;
  titulo: string;
  precoUnitario: number;
  insurance_value?: number;
  quantidade: number;
  tipo: "combo" | "unitario" | "polaroid" | "lembrancinha" | "campanha";
  detalhes?: string;
  imagem?: string;
  requiresDeposit?: boolean;
  totalUnidades?: number;
  stock: number;
  minQuantity: number;
  deliveryNote?: "Retirada" | "Entrega" | "Retirada ou Entrega" | string | null;
}

export interface ShippingOption {
  id: string;
  name: string;
  price: number;
  deliveryTime: string;
  distanceKm?: number;
  lat?: number;
  lng?: number;
}

export interface AddressExtras {
  lat?: number;
  lng?: number;
  city?: string;
  street?: string;
  neighborhood?: string;
  state?: string;
  number?: string;
  complement?: string;
  addressLabel?: string;
}

export interface StreetSearchInput {
  street: string;
  number?: string;
  neighborhood?: string;
  complement?: string;
  city?: string;
  state?: string;
}

export interface StructuredAddress {
  zipCode: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  lat?: number;
  lng?: number;
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  getTotalValue: () => number;
  getTotalWithShipping: () => number;
  getTotalItems: () => number;
  isScrolled: boolean;
  // Frete e Endereço completo
  shippingOptions: ShippingOption[];
  selectedShipping: ShippingOption | null;
  isCalculatingShipping: boolean;
  clientAddress: string;
  clientZipCode: string;
  structuredAddress: StructuredAddress | null;
  shippingError: string;
  allowsDelivery: boolean;
  calculateByLocation: () => void;
  calculateByZipCode: (
    zipCode: string,
    extras?: AddressExtras,
  ) => Promise<void>;
  calculateByStreet: (input: StreetSearchInput) => Promise<void>;
  selectShipping: (option: ShippingOption) => void;
  setClientAddress: (address: string | null) => void;
  setClientZipCode: (zip: string) => void;
  setStructuredAddress: (address: StructuredAddress | null) => void;
  paymentMethod: "PIX" | "CARD" | "PIX_DEPOSIT";
  setPaymentMethod: (method: "PIX" | "CARD" | "PIX_DEPOSIT") => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const PICKUP_OPTION: ShippingOption = {
  id: "pickup",
  name: "Retirada no local (Ateliê - Fortaleza)",
  price: 0,
  deliveryTime: "Combinar horário",
};

function formatFullAddress(parts: {
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zipCode?: string;
}): string {
  const streetLine = [
    parts.street,
    parts.number ? `nº ${parts.number}` : "",
    parts.complement ? `(${parts.complement})` : "",
  ]
    .filter(Boolean)
    .join(", ");

  const cityLine = [
    parts.neighborhood,
    parts.city && parts.state ? `${parts.city}/${parts.state}` : parts.city,
  ]
    .filter(Boolean)
    .join(" - ");

  const zipFormatted =
    parts.zipCode && parts.zipCode.length === 8
      ? `CEP ${parts.zipCode.slice(0, 5)}-${parts.zipCode.slice(5)}`
      : "";

  return [streetLine, cityLine, zipFormatted].filter(Boolean).join(" • ");
}

function isValidCoord(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isScrolled, setIsScrolled] = useState(false);

  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([]);
  const [selectedShipping, setSelectedShipping] =
    useState<ShippingOption | null>(null);
  const [isCalculatingShipping, setIsCalculatingShipping] = useState(false);
  const [clientAddress, setClientAddressState] = useState("");
  const setClientAddress = (address: string | null) =>
    setClientAddressState(address ?? "");
  const [clientZipCode, setClientZipCode] = useState("");
  const [structuredAddress, setStructuredAddress] =
    useState<StructuredAddress | null>(null);
  const [shippingError, setShippingError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "PIX" | "CARD" | "PIX_DEPOSIT"
  >("PIX");

  const allowsDelivery = !cart.some(
    (item) => item.deliveryNote?.trim() === "Retirada",
  );
  const isLocalFortaleza =
    selectedShipping?.id === "pickup" ||
    selectedShipping?.id === "moto-express" ||
    selectedShipping?.name.toLowerCase().includes("moto");

  const hasDepositItems = cart.some((item) => Boolean(item.requiresDeposit));
  const canUseDepositOption = hasDepositItems && isLocalFortaleza;

  useEffect(() => {
    if (paymentMethod === "PIX_DEPOSIT" && !canUseDepositOption) {
      setPaymentMethod("PIX");
    }
  }, [paymentMethod, canUseDepositOption]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 0);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const savedCart = localStorage.getItem("@mimozi_cart");
    const token = localStorage.getItem("@mimozi_token");

    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (e) {
        console.error("Erro ao carregar carrinho", e);
      }
    }

    if (!token) {
      localStorage.removeItem("@mimozi_shipping");
      localStorage.removeItem("@mimozi_client_address");
      localStorage.removeItem("@mimozi_client_zip");
      localStorage.removeItem("@mimozi_structured_address");
      localStorage.removeItem("@mimozi_client_number");
      localStorage.removeItem("@mimozi_client_complement");

      setSelectedShipping(null);
      setClientAddress("");
      setClientZipCode("");
      setStructuredAddress(null);
      return;
    }

    const savedShipping = localStorage.getItem("@mimozi_shipping");
    const savedAddress = localStorage.getItem("@mimozi_client_address");
    const savedZip = localStorage.getItem("@mimozi_client_zip");
    const savedStructured = localStorage.getItem("@mimozi_structured_address");

    if (savedShipping) {
      try {
        setSelectedShipping(JSON.parse(savedShipping));
      } catch (e) {
        console.error("Erro ao carregar frete", e);
      }
    }

    if (savedStructured) {
      try {
        setStructuredAddress(JSON.parse(savedStructured));
      } catch (e) {
        console.error("Erro ao carregar endereço estruturado", e);
      }
    }

    if (savedAddress) setClientAddress(savedAddress);
    if (savedZip) setClientZipCode(savedZip);
  }, []);

  useEffect(() => {
    localStorage.setItem("@mimozi_cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (selectedShipping) {
      localStorage.setItem(
        "@mimozi_shipping",
        JSON.stringify(selectedShipping),
      );
    } else {
      localStorage.removeItem("@mimozi_shipping");
    }
  }, [selectedShipping]);

  useEffect(() => {
    if (
      !allowsDelivery &&
      selectedShipping &&
      selectedShipping.id !== "pickup"
    ) {
      setShippingOptions([PICKUP_OPTION]);
      setSelectedShipping(PICKUP_OPTION);
    }
  }, [allowsDelivery, selectedShipping]);

  const addToCart = (newItem: CartItem) => {
    setCart((prev) => {
      const exists = prev.some(
        (i) => i.id === newItem.id && i.detalhes === newItem.detalhes,
      );

      if (exists) {
        return prev.map((item) =>
          item.id === newItem.id && item.detalhes === newItem.detalhes
            ? { ...item, quantidade: item.quantidade + newItem.quantidade }
            : item,
        );
      }

      return [...prev, newItem];
    });
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const clearCart = () => {
    setCart([]);
    setSelectedShipping(null);
    setShippingOptions([]);
    setShippingError("");
    localStorage.removeItem("@mimozi_cart");
    localStorage.removeItem("@mimozi_shipping");
  };

  const getTotalValue = () => {
    return cart.reduce(
      (total, item) => total + item.precoUnitario * item.quantidade,
      0,
    );
  };

  const getTotalWithShipping = () => {
    const subtotal = getTotalValue();
    const shippingCost = selectedShipping ? selectedShipping.price : 0;
    return subtotal + shippingCost;
  };

  const getTotalItems = () => {
    return cart.reduce(
      (total, item) =>
        total +
        (typeof item.totalUnidades === "number" && item.totalUnidades > 0
          ? item.totalUnidades
          : item.quantidade),
      0,
    );
  };

  // Padrão de fallback para o Melhor Envio (cm e kg)
  const buildPackageData = () => {
    const totalPhysicalUnits = getTotalItems() || 1;
    return {
      weight: Number(Math.max(0.3, totalPhysicalUnits * 0.08).toFixed(2)),
      width: 16,
      height: Math.min(30, 4 + Math.ceil(totalPhysicalUnits / 5) * 2),
      length: 22,
    };
  };

  const calculateByZipCode = async (rawZip: string, extras?: AddressExtras) => {
    const cleanZip = rawZip.replace(/\D/g, "");
    setShippingError("");

    const savedNumber =
      extras?.number ?? localStorage.getItem("@mimozi_client_number") ?? "";
    const savedComplement =
      extras?.complement ??
      localStorage.getItem("@mimozi_client_complement") ??
      "";

    if (!allowsDelivery) {
      setShippingOptions([PICKUP_OPTION]);
      setSelectedShipping(PICKUP_OPTION);
      return;
    }

    if (cleanZip.length !== 8 && !extras?.city) {
      setShippingError("Informe um CEP válido com 8 dígitos.");
      return;
    }

    setIsCalculatingShipping(true);
    try {
      let street = extras?.street || "";
      let neighborhood = extras?.neighborhood || "";
      let resolvedCity = extras?.city || "";
      let state = extras?.state || "";

      if (cleanZip.length === 8 && (!street || !resolvedCity)) {
        const viaCepRes = await fetch(
          `https://viacep.com.br/ws/${cleanZip}/json/`,
        );
        const viaCep = await viaCepRes.json();
        if (viaCep?.erro) {
          throw new Error("CEP não encontrado.");
        }
        street = street || viaCep.logradouro || "";
        neighborhood = neighborhood || viaCep.bairro || "";
        resolvedCity = resolvedCity || viaCep.localidade || "";
        state = state || viaCep.uf || "";
      }

      const resolvedAddress =
        extras?.addressLabel ||
        formatFullAddress({
          street,
          number: savedNumber.trim(),
          complement: savedComplement.trim(),
          neighborhood,
          city: resolvedCity,
          state,
          zipCode: cleanZip,
        });

      if (cleanZip.length === 8) {
        setClientZipCode(cleanZip);
        localStorage.setItem("@mimozi_client_zip", cleanZip);
      } else {
        setClientZipCode("");
        localStorage.removeItem("@mimozi_client_zip");
      }

      if (resolvedAddress) {
        setClientAddress(resolvedAddress);
        localStorage.setItem("@mimozi_client_address", resolvedAddress);
      }

      // Nunca reaproveita lat/lng antigos quando o cálculo é por um novo CEP sem coords
      const explicitLat = isValidCoord(extras?.lat) ? extras.lat : undefined;
      const explicitLng = isValidCoord(extras?.lng) ? extras.lng : undefined;

      const results = await calculateShipping({
        clientLat: explicitLat,
        clientLng: explicitLng,
        clientCity: resolvedCity,
        clientZipCode: cleanZip,
        clientStreet: street,
        clientNumber: savedNumber.trim(),
        packageData: buildPackageData(),
      });

      const quoteOptions: ShippingOption[] = (
        Array.isArray(results) ? results : []
      ).map((r: any, index: number) => ({
        id: r.id || `ship-${index}`,
        name: r.name,
        price: Number(r.price),
        deliveryTime: r.deliveryTime,
        ...(isValidCoord(r.distanceKm) ? { distanceKm: r.distanceKm } : {}),
        ...(isValidCoord(r.lat) ? { lat: r.lat } : {}),
        ...(isValidCoord(r.lng) ? { lng: r.lng } : {}),
      }));

      const resolvedLat = explicitLat ?? quoteOptions[0]?.lat;
      const resolvedLng = explicitLng ?? quoteOptions[0]?.lng;

      const nextStructured: StructuredAddress = {
        zipCode: cleanZip,
        street,
        number: savedNumber.trim(),
        complement: savedComplement.trim(),
        neighborhood,
        city: resolvedCity,
        state,
        ...(isValidCoord(resolvedLat) ? { lat: resolvedLat } : {}),
        ...(isValidCoord(resolvedLng) ? { lng: resolvedLng } : {}),
      };
      setStructuredAddress(nextStructured);
      localStorage.setItem(
        "@mimozi_structured_address",
        JSON.stringify(nextStructured),
      );

      const allOptions: ShippingOption[] = [PICKUP_OPTION, ...quoteOptions];
      setShippingOptions(allOptions);

      if (quoteOptions.length > 0) {
        setSelectedShipping(quoteOptions[0]);
      } else {
        setSelectedShipping(PICKUP_OPTION);
      }
    } catch (error: any) {
      console.error("Erro ao calcular frete:", error);
      setShippingError(
        error?.message || "Não foi possível calcular o frete agora.",
      );
      setShippingOptions([PICKUP_OPTION]);
      setSelectedShipping(PICKUP_OPTION);
    } finally {
      setIsCalculatingShipping(false);
    }
  };

  const calculateByStreet = async (input: StreetSearchInput) => {
    setShippingError("");

    const cleanStreet = input.street.trim();
    const cleanNumber = (input.number || "").trim();
    const cleanNeighborhood = (input.neighborhood || "").trim();
    const cleanComplement = (input.complement || "").trim();
    const resolvedCity = (input.city || "Fortaleza").trim();
    const resolvedState = (input.state || "CE").trim().toUpperCase();

    if (cleanStreet.length < 3) {
      setShippingError("Informe pelo menos o nome da rua ou avenida.");
      return;
    }

    if (!allowsDelivery) {
      setShippingOptions([PICKUP_OPTION]);
      setSelectedShipping(PICKUP_OPTION);
      return;
    }

    setIsCalculatingShipping(true);

    try {
      const query = [
        cleanStreet,
        cleanNumber,
        cleanNeighborhood,
        resolvedCity,
        resolvedState,
        "Brasil",
      ]
        .filter(Boolean)
        .join(", ");

      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&accept-language=pt-BR&limit=1&q=${encodeURIComponent(query)}`,
      );

      if (!nomRes.ok) {
        throw new Error("Não foi possível buscar o endereço informado.");
      }

      const results = (await nomRes.json()) as Array<{
        lat?: string;
        lon?: string;
        address?: {
          road?: string;
          pedestrian?: string;
          house_number?: string;
          suburb?: string;
          neighbourhood?: string;
          city?: string;
          town?: string;
          municipality?: string;
          state_code?: string;
          postcode?: string;
        };
      }>;

      const best = results?.[0];
      const lat = Number(best?.lat);
      const lng = Number(best?.lon);

      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        throw new Error(
          "Endereço não encontrado. Tente incluir o bairro ou informar o CEP.",
        );
      }

      const addr = best?.address || {};
      const finalStreet = addr.road || addr.pedestrian || cleanStreet;
      const finalNumber = cleanNumber || addr.house_number || "";
      const finalNeighborhood =
        cleanNeighborhood || addr.suburb || addr.neighbourhood || "";
      const finalCity =
        addr.city || addr.town || addr.municipality || resolvedCity;
      const finalState = addr.state_code || resolvedState;
      const zipFromGeo = (addr.postcode || "").replace(/\D/g, "");

      if (finalNumber) {
        localStorage.setItem("@mimozi_client_number", finalNumber);
      }
      if (cleanComplement) {
        localStorage.setItem("@mimozi_client_complement", cleanComplement);
      }

      await calculateByZipCode(zipFromGeo, {
        lat,
        lng,
        street: finalStreet,
        number: finalNumber,
        complement: cleanComplement,
        neighborhood: finalNeighborhood,
        city: finalCity,
        state: finalState,
      });
    } catch (error: any) {
      console.error("Erro ao buscar por rua:", error);
      setShippingError(
        error?.message || "Não foi possível localizar esse endereço.",
      );
      setShippingOptions([PICKUP_OPTION]);
      setSelectedShipping(PICKUP_OPTION);
    } finally {
      setIsCalculatingShipping(false);
    }
  };

  const calculateByLocation = () => {
    if (!navigator.geolocation) {
      setShippingError("Seu navegador não suporta geolocalização.");
      return;
    }

    setShippingError("");
    setIsCalculatingShipping(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;

          const geoRes = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=pt-BR&lat=${latitude}&lon=${longitude}`,
          );
          const geoData = await geoRes.json();
          const addr = geoData?.address || {};

          const street = addr.road || addr.pedestrian || "";
          const houseNumber = addr.house_number || "";
          const neighborhood = addr.suburb || addr.neighbourhood || "";
          const city =
            addr.city || addr.town || addr.municipality || "Fortaleza";
          const state = addr.state_code || "CE";
          const zipCode = (addr.postcode || "").replace(/\D/g, "");

          if (houseNumber) {
            localStorage.setItem("@mimozi_client_number", houseNumber);
          }

          await calculateByZipCode(zipCode, {
            lat: latitude,
            lng: longitude,
            street,
            number: houseNumber,
            neighborhood,
            city,
            state,
          });
        } catch (error) {
          console.error("Erro ao obter localização:", error);
          setShippingError(
            "Não foi possível identificar seu endereço pelo GPS.",
          );
          setIsCalculatingShipping(false);
        }
      },
      () => {
        setShippingError("Permissão de localização negada. Digite seu CEP.");
        setIsCalculatingShipping(false);
      },
    );
  };

  const selectShipping = (option: ShippingOption) => {
    setSelectedShipping(option);
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        clearCart,
        getTotalValue,
        getTotalWithShipping,
        getTotalItems,
        isScrolled,
        shippingOptions,
        selectedShipping,
        isCalculatingShipping,
        clientAddress,
        clientZipCode,
        structuredAddress,
        shippingError,
        allowsDelivery,
        calculateByLocation,
        calculateByZipCode,
        calculateByStreet,
        selectShipping,
        setClientAddress,
        setClientZipCode,
        setStructuredAddress,
        paymentMethod,
        setPaymentMethod,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart deve ser usado dentro de um CartProvider");
  }
  return context;
}

"use client";

import { useState } from "react";
import { calculateShipping } from "../actions/shipping";

export function ShippingCalculator({ product }: { product: any }) {
  const [options, setOptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  function handleUseMyLocation() {
    if (!navigator.geolocation) {
      alert("Geolocalização não suportada pelo navegador.");
      return;
    }

    setLoading(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        // 1. Converte lat/lng em Cidade e CEP (usando Nominatim gratuito)
        const geoRes = await fetch(
          `https://openstreetmap.org{latitude}&lon=${longitude}`,
        );
        const geoData = await geoRes.json();

        const clientCity =
          geoData.address.city ||
          geoData.address.town ||
          geoData.address.municipality;
        const clientZipCode = geoData.address.postcode?.replace(/\D/g, "");

        // 2. Chama o servidor para calcular o frete
        const results = await calculateShipping({
          clientLat: latitude,
          clientLng: longitude,
          clientCity,
          clientZipCode,
          packageData: product,
        });

        setOptions(results);
        setLoading(false);
      },
      () => {
        alert("Não foi possível obter sua localização. Digite seu CEP.");
        setLoading(false);
      },
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={handleUseMyLocation}
        disabled={loading}
        className="border px-4 py-2 rounded font-medium"
      >
        {loading ? "Calculando frete..." : "Usar minha localização atual"}
      </button>

      {options.length > 0 && (
        <ul className="flex flex-col gap-2 mt-2">
          {options.map((opt, idx) => (
            <li key={idx} className="flex justify-between border p-3 rounded">
              <span>
                {opt.name} ({opt.deliveryTime})
              </span>
              <strong>R$ {opt.price.toFixed(2)}</strong>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

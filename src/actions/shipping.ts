"use server";

const STORE_CONFIG = {
  city: process.env.STORE_CITY || "Fortaleza",
  zipCode: (process.env.STORE_ZIP_CODE || "60733420").replace(/\D/g, ""),
  lat: Number(process.env.STORE_LAT || -3.81969),
  lng: Number(process.env.STORE_LNG || -38.61511),
  baseMotoFee: Number(process.env.MOTO_BASE_FEE || 6.0),
  pricePerKm: Number(process.env.MOTO_PRICE_PER_KM || 1.8),
  minMotoFee: Number(process.env.MOTO_MIN_FEE || 8.0),
};

export interface CalculateShippingInput {
  clientLat?: number;
  clientLng?: number;
  clientCity?: string;
  clientZipCode?: string;
  clientStreet?: string;
  clientNumber?: string;
  packageData?: {
    weight?: number;
    width?: number;
    height?: number;
    length?: number;
  };
}

export interface ShippingQuote {
  id: string;
  name: string;
  price: number;
  deliveryTime: string;
  distanceKm?: number;
  lat?: number;
  lng?: number;
}

function normalizeText(value?: string): string {
  return (value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

async function geocodeAddressNominatim(
  query: string,
): Promise<{ lat: number; lng: number } | null> {
  if (!query.trim()) return null;
  try {
    const nomRes = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&accept-language=pt-BR&limit=1&q=${encodeURIComponent(query)}`,
      {
        headers: { "User-Agent": "MimoziPersonalizados/1.0" },
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!nomRes.ok) return null;
    const nomData = await nomRes.json();
    if (Array.isArray(nomData) && nomData[0]?.lat && nomData[0]?.lon) {
      const lat = Number(nomData[0].lat);
      const lng = Number(nomData[0].lon);
      if (
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        lat !== 0 &&
        lng !== 0
      ) {
        return { lat, lng };
      }
    }
  } catch {
    // Fallback silencioso
  }
  return null;
}

async function resolveCoordsFromAddressOrZip(params: {
  cleanZip: string;
  street?: string;
  number?: string;
  city?: string;
}): Promise<{ lat: number; lng: number; city?: string } | null> {
  const { cleanZip, street, number, city } = params;

  // 1ª Tentativa: Nominatim com RUA + NÚMERO + CIDADE (muito mais preciso que CEP puro)
  if (street && city) {
    const fullQuery = [street, number, city, "CE", "Brasil"]
      .filter(Boolean)
      .join(", ");
    const byStreet = await geocodeAddressNominatim(fullQuery);
    if (byStreet) return { ...byStreet, city };
  }

  if (cleanZip.length !== 8) return null;

  // 2ª Tentativa: BrasilAPI v2 para obter rua/bairro e/ou coordenadas
  try {
    const res = await fetch(`https://brasilapi.com.br/api/cep/v2/${cleanZip}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = await res.json();
      const resolvedCity = data?.city || city;

      // Se a BrasilAPI tiver o nome da rua, tenta geocodificar pela rua no Nominatim primeiro
      if (data?.street && resolvedCity) {
        const byApiStreet = await geocodeAddressNominatim(
          [
            data.street,
            number,
            data.neighborhood,
            resolvedCity,
            data.state || "CE",
            "Brasil",
          ]
            .filter(Boolean)
            .join(", "),
        );
        if (byApiStreet) return { ...byApiStreet, city: resolvedCity };
      }

      // Se não achou pela rua, usa a coordenada da BrasilAPI v2
      const lat = Number(data?.location?.coordinates?.latitude);
      const lng = Number(data?.location?.coordinates?.longitude);
      if (
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        lat !== 0 &&
        lng !== 0
      ) {
        return { lat, lng, city: resolvedCity };
      }

      // Último recurso: bairro + cidade
      if (data?.neighborhood && resolvedCity) {
        const byNeighborhood = await geocodeAddressNominatim(
          `${data.neighborhood}, ${resolvedCity}, ${data.state || "CE"}, Brasil`,
        );
        if (byNeighborhood) return { ...byNeighborhood, city: resolvedCity };
      }
    }
  } catch {
    // Fallback silencioso
  }

  return null;
}

export async function calculateShipping({
  clientLat,
  clientLng,
  clientCity,
  clientZipCode,
  clientStreet,
  clientNumber,
  packageData,
}: CalculateShippingInput): Promise<ShippingQuote[]> {
  const cleanZip = String(clientZipCode || "").replace(/\D/g, "");
  let resolvedCity = clientCity || "";
  let targetLat = clientLat;
  let targetLng = clientLng;

  // Se faltam coordenadas, resolve priorizando rua/número e depois CEP
  if (
    typeof targetLat !== "number" ||
    typeof targetLng !== "number" ||
    !Number.isFinite(targetLat) ||
    !Number.isFinite(targetLng)
  ) {
    const resolved = await resolveCoordsFromAddressOrZip({
      cleanZip,
      street: clientStreet,
      number: clientNumber,
      city: resolvedCity,
    });
    if (resolved) {
      targetLat = resolved.lat;
      targetLng = resolved.lng;
      if (!resolvedCity && resolved.city) {
        resolvedCity = resolved.city;
      }
    }
  }

  const isSameCity =
    Boolean(resolvedCity) &&
    normalizeText(resolvedCity) === normalizeText(STORE_CONFIG.city);

  // CENÁRIO 1: MESMA CIDADE (Fortaleza) -> Entrega Expressa Moto / App via OSRM
  if (isSameCity) {
    if (
      typeof targetLat === "number" &&
      typeof targetLng === "number" &&
      Number.isFinite(targetLat) &&
      Number.isFinite(targetLng)
    ) {
      try {
        const routeRes = await fetch(
          `https://router.project-osrm.org/route/v1/driving/${STORE_CONFIG.lng},${STORE_CONFIG.lat};${targetLng},${targetLat}?overview=false`,
          { signal: AbortSignal.timeout(8000) },
        );

        if (routeRes.ok) {
          const routeData = await routeRes.json();
          const distanceMeters = routeData?.routes?.[0]?.distance;

          if (typeof distanceMeters === "number" && distanceMeters >= 0) {
            const distanceInKm = distanceMeters / 1000;
            const estimatedPrice =
              STORE_CONFIG.baseMotoFee + distanceInKm * STORE_CONFIG.pricePerKm;

            return [
              {
                id: "moto-express",
                name: `Entrega Expressa (Moto / App) - ${distanceInKm.toFixed(1)} km`,
                price: Number(
                  Math.max(estimatedPrice, STORE_CONFIG.minMotoFee).toFixed(2),
                ),
                deliveryTime: "Mesmo dia (após produção)",
                distanceKm: Number(distanceInKm.toFixed(1)),
                lat: targetLat,
                lng: targetLng,
              },
            ];
          }
        }
      } catch (err) {
        console.error("Erro OSRM:", err);
      }
    }

    // Fallback seguro se o cliente é de Fortaleza mas OSRM/coordenadas falharem
    return [
      {
        id: "moto-fixed-fortaleza",
        name: "Entrega Local (Fortaleza - Taxa Fixa Estimada)",
        price: 12.0,
        deliveryTime: "Mesmo dia (após produção)",
      },
    ];
  }

  // CENÁRIO 2: OUTRA CIDADE -> API do Melhor Envio
  if (cleanZip.length !== 8) {
    throw new Error("CEP inválido para cálculo de frete.");
  }

  if (!process.env.MELHOR_ENVIO_TOKEN) {
    throw new Error(
      "Token do Melhor Envio não configurado para entregas fora de Fortaleza.",
    );
  }

  const meBaseUrl = (
    process.env.MELHOR_ENVIO_URL || "https://melhorenvio.com.br"
  ).replace(/\/+$/, "");

  const response = await fetch(`${meBaseUrl}/api/v2/me/shipment/calculate`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.MELHOR_ENVIO_TOKEN}`,
      "User-Agent":
        process.env.MELHOR_ENVIO_USER_AGENT ||
        "Mimozi Personalizados (contatomimozi.personalizados@gmail.com)",
    },
    body: JSON.stringify({
      from: { postal_code: STORE_CONFIG.zipCode },
      to: { postal_code: cleanZip },
      package: {
        height: packageData?.height || 10,
        width: packageData?.width || 15,
        length: packageData?.length || 20,
        weight: packageData?.weight || 0.3,
      },
    }),
    signal: AbortSignal.timeout(8000),
  });

  const data = await response.json();

  if (!response.ok || !Array.isArray(data)) {
    throw new Error(
      data?.message ||
        data?.error ||
        "Não foi possível cotar o frete no momento.",
    );
  }

  return data
    .filter((item: any) => !item?.error)
    .map((item: any, idx: number) => ({
      id: `${item?.company?.id ?? "ship"}-${item?.id ?? idx}`,
      name: `${item?.company?.name || "Transportadora"} - ${item?.name || "Envio"}`,
      price: Number(item?.custom_price ?? item?.price ?? 0),
      deliveryTime: `${item?.delivery_time ?? "?"} dias úteis (após produção)`,
    }));
}

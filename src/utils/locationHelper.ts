export type FortalezaLocationStatus = "UNKNOWN" | "FORTALEZA" | "OUTSIDE";

export function checkFortalezaLocation(params: {
  selectedShipping?: { id?: string; name?: string } | null;
  zipCode?: string | null;
  city?: string | null;
}): FortalezaLocationStatus {
  const { selectedShipping, zipCode, city } = params;

  // 1. Se já calculou frete, a modalidade manda
  if (selectedShipping?.id) {
    if (
      selectedShipping.id === "pickup" ||
      selectedShipping.id.includes("moto") ||
      selectedShipping.name?.toLowerCase().includes("moto")
    ) {
      return "FORTALEZA";
    }
    return "OUTSIDE";
  }

  // 2. Se já informou CEP (no modal de endereço ou no perfil salvo)
  const cleanZip = (zipCode || "").replace(/\D/g, "");
  if (cleanZip.length === 8) {
    const prefix = Number(cleanZip.slice(0, 3));
    // Faixa oficial de Fortaleza e Região Metropolitana imediata atendida por motoboy: 600xx a 615xx
    if (prefix >= 600 && prefix <= 615) {
      return "FORTALEZA";
    }
    return "OUTSIDE";
  }

  // 3. Se tem cidade preenchida
  if (city?.trim()) {
    return city.trim().toLowerCase() === "fortaleza" ? "FORTALEZA" : "OUTSIDE";
  }

  // 4. Cliente ainda não informou CEP nem calculou frete
  return "UNKNOWN";
}

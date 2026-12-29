// api.ts

import { Product } from "./type";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333";

function authHeaders(token: string) {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

function normalizeId(id: string): string {
  const cleanId = id?.trim();
  if (!cleanId) {
    throw new Error("ID do produto inválido.");
  }
  return encodeURIComponent(cleanId);
}

export async function adminLogin(password: string): Promise<string> {
  const res = await fetch(`${BASE_URL}/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || data.message || "Senha inválida");
  return data.token;
}

export async function fetchAdminProducts(token: string): Promise<Product[]> {
  const res = await fetch(`${BASE_URL}/admin/products`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  if (!res.ok) throw new Error("Erro ao carregar itens");
  return res.json();
}

export async function createAdminProduct(
  token: string,
  payload: Record<string, unknown>,
): Promise<Product> {
  if (!token) {
    // Redireciona para o login do admin ou exige autenticar novamente
    console.log("Sessão expirada. Faça login novamente.");
    throw new Error("UNAUTHORIZED");
  }
  const res = await fetch(`${BASE_URL}/admin/products`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  const data = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(data.error || data.message || "Erro ao cadastrar item");
  return data;
}

export async function updateAdminProduct(
  token: string,
  id: string,
  payload: Record<string, unknown>,
): Promise<Product> {
  const encodedId = normalizeId(id);

  const res = await fetch(`${BASE_URL}/admin/products/${encodedId}`, {
    method: "PATCH",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });

  if (res.status === 401) {
    throw new Error("UNAUTHORIZED");
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(
      errBody.error || errBody.message || `Erro HTTP ${res.status} ao editar`,
    );
  }

  return res.json();
}

export async function deleteAdminProduct(
  token: string,
  id: string,
): Promise<void> {
  const encodedId = normalizeId(id);

  const res = await fetch(`${BASE_URL}/admin/products/${encodedId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  if (!res.ok && res.status !== 204) {
    throw new Error("Erro ao remover item");
  }
}

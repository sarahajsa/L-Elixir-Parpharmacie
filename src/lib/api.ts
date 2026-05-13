import type { Product } from "@/data/products";
import { authHeaders, getStoredAccessToken, getApiBase } from "@/lib/authApi";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

/** Liste produits : gère la réponse paginée ou tableau brut. */
export function parseProductList(data: unknown): Product[] {
  if (Array.isArray(data)) return data as Product[];
  if (data && typeof data === "object" && "results" in data && Array.isArray((data as { results: unknown }).results)) {
    return (data as { results: Product[] }).results;
  }
  return [];
}

export async function fetchProductByBarcode(code: string): Promise<Product | null> {
  const trimmed = code.trim();
  if (!trimmed) return null;
  const url = `${API_BASE}/api/products/by-barcode/?code=${encodeURIComponent(trimmed)}`;
  const response = await fetch(url);
  if (!response.ok) return null;
  return (await response.json()) as Product;
}

export type ApiProduct = Product & { count_in_stock?: number; is_active?: boolean; barcode?: string };

export async function fetchProductsApi(): Promise<ApiProduct[]> {
  const base = getApiBase();
  const r = await fetch(`${base}/api/products/`);
  if (!r.ok) return [];
  return parseProductList(await r.json()) as ApiProduct[];
}

export async function patchProductStockApi(productId: number, countInStock: number): Promise<ApiProduct> {
  const base = getApiBase();
  const access = getStoredAccessToken();
  if (!access) throw new Error("Non connecté");

  const r = await fetch(`${base}/api/products/${productId}/stock/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders(access) },
    body: JSON.stringify({ count_in_stock: countInStock }),
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(t.slice(0, 200) || r.statusText);
  }
  return (await r.json()) as ApiProduct;
}

export async function patchProductImageApi(productId: number, file: File): Promise<ApiProduct> {
  const base = getApiBase();
  const access = getStoredAccessToken();
  if (!access) throw new Error("Non connecté");

  const fd = new FormData();
  fd.append("image", file);

  const r = await fetch(`${base}/api/products/${productId}/image/`, {
    method: "PATCH",
    headers: { ...authHeaders(access) },
    body: fd,
  });

  if (!r.ok) {
    const t = await r.text();
    throw new Error(t.slice(0, 200) || r.statusText);
  }

  return (await r.json()) as ApiProduct;
}

export async function patchProductImageFromUrlApi(productId: number, imageUrl: string): Promise<ApiProduct> {
  const base = getApiBase();
  const access = getStoredAccessToken();
  if (!access) throw new Error("Non connecté");

  const r = await fetch(`${base}/api/products/${productId}/image-from-url/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders(access) },
    body: JSON.stringify({ image: imageUrl }),
  });

  if (!r.ok) {
    const t = await r.text();
    throw new Error(t.slice(0, 200) || r.statusText);
  }

  return (await r.json()) as ApiProduct;
}


export async function patchProductApi(productId: number, data: Partial<ApiProduct>): Promise<ApiProduct> {
  const base = getApiBase();
  const access = getStoredAccessToken();
  if (!access) throw new Error("Non connecté");
  const r = await fetch(`${base}/api/products/${productId}/update/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders(access) },
    body: JSON.stringify(data),
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(t.slice(0, 200) || r.statusText);
  }
  return (await r.json()) as ApiProduct;
}

export async function createProductApi(payload: Partial<ApiProduct>): Promise<ApiProduct> {
  const base = getApiBase();
  const access = getStoredAccessToken();
  if (!access) throw new Error("Non connecté");

  const r = await fetch(`${base}/api/products/`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(access) },
    body: JSON.stringify(payload),
  });

  if (!r.ok) {
    const t = await r.text();
    throw new Error(t.slice(0, 200) || r.statusText);
  }

  return (await r.json()) as ApiProduct;
}

export async function deleteProductApi(productId: number): Promise<void> {
  const base = getApiBase();
  const access = getStoredAccessToken();
  if (!access) throw new Error("Non connecté");

  const r = await fetch(`${base}/api/products/${productId}/delete/`, {
    method: "DELETE",
    headers: { ...authHeaders(access) },
  });

  if (!r.ok) {
    const t = await r.text();
    throw new Error(t.slice(0, 200) || r.statusText);
  }
}




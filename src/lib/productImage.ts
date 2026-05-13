import type { Product } from "@/data/products";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

/** URL affichable ; si l’URL distante est cassée, le composant peut utiliser imageFallbackUrl. */
export function resolveProductImageSrc(product: Product): string {
  const raw = product.image?.trim() ?? "";
  if (!raw) return imageFallbackUrl(product);
  if (raw.startsWith("http")) return raw;
  return `${API_BASE.replace(/\/$/, "")}${raw.startsWith("/") ? "" : "/"}${raw}`;
}

export function imageFallbackUrl(product: Pick<Product, "id" | "slug" | "name">): string {
  const seed = encodeURIComponent(product.slug || product.name || String(product.id));
  return `https://picsum.photos/seed/${seed}/800/800`;
}

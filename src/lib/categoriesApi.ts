import { CATEGORY_ICONS, SHOP_CATEGORY_SLUG_ORDER } from "@/data/products";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

export type ApiCategory = {
  id: number;
  name: string;
  slug: string;
  description: string;
  product_count: number;
};

export type CategoryTile = ApiCategory & { icon: string };

export async function fetchCategoriesApi(): Promise<ApiCategory[]> {
  const r = await fetch(`${API_BASE}/api/products/categories/`);
  if (!r.ok) {
    const t = await r.text();
    throw new Error(t.slice(0, 200) || r.statusText);
  }
  const data = await r.json();
  return Array.isArray(data) ? data : [];
}

/** Trie et ajoute les icônes locales ; catégories inconnues en fin de liste. */
export function decorateCategoriesForShop(list: ApiCategory[]): CategoryTile[] {
  const order = new Map(SHOP_CATEGORY_SLUG_ORDER.map((s, i) => [s, i]));
  const sorted = [...list].sort((a, b) => {
    const ia = order.get(a.slug) ?? 99;
    const ib = order.get(b.slug) ?? 99;
    if (ia !== ib) return ia - ib;
    return a.name.localeCompare(b.name, "fr");
  });
  return sorted.map((c) => ({
    ...c,
    icon: CATEGORY_ICONS[c.slug] ?? "📦",
  }));
}

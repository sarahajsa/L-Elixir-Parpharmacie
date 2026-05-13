import { getApiBase, getStoredAccessToken, authHeaders } from "@/lib/authApi";

export type ApiProductReviewPublic = {
  id: number;
  rating: number;
  comment: string;
  created_at: string;
  author_label: string;
};

export type ApiProductReviewModeration = {
  id: number;
  product: number;
  product_name: string;
  user_email: string;
  rating: number;
  comment: string;
  is_approved: boolean;
  created_at: string;
};

export async function fetchProductReviewsApi(productId: number): Promise<ApiProductReviewPublic[]> {
  const base = getApiBase();
  const r = await fetch(`${base}/api/products/${productId}/reviews/`);
  if (!r.ok) {
    const t = await r.text();
    throw new Error(t.slice(0, 200) || r.statusText);
  }
  const data = await r.json();
  return Array.isArray(data) ? data : [];
}

export async function postProductReviewApi(
  productId: number,
  payload: { rating: number; comment: string }
): Promise<void> {
  const base = getApiBase();
  const access = getStoredAccessToken();
  if (!access) throw new Error("Connectez-vous pour laisser un avis.");
  const r = await fetch(`${base}/api/products/${productId}/reviews/`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(access) },
    body: JSON.stringify(payload),
  });
  if (!r.ok) {
    const t = await r.text();
    try {
      const j = JSON.parse(t) as { detail?: string };
      if (typeof j.detail === "string") throw new Error(j.detail);
    } catch (e) {
      if (e instanceof Error && e.message !== t) throw e;
    }
    throw new Error(t.slice(0, 300) || r.statusText);
  }
}

export async function fetchPendingReviewsModerationApi(): Promise<ApiProductReviewModeration[]> {
  const base = getApiBase();
  const access = getStoredAccessToken();
  if (!access) throw new Error("Non connecté");
  const r = await fetch(`${base}/api/products/reviews/moderation/`, { headers: { ...authHeaders(access) } });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(t.slice(0, 200) || r.statusText);
  }
  const data = await r.json();
  return Array.isArray(data) ? data : [];
}

export async function approveProductReviewApi(reviewId: number): Promise<void> {
  const base = getApiBase();
  const access = getStoredAccessToken();
  if (!access) throw new Error("Non connecté");
  const r = await fetch(`${base}/api/products/reviews/${reviewId}/approve/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders(access) },
    body: JSON.stringify({ is_approved: true }),
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(t.slice(0, 200) || r.statusText);
  }
}

export async function rejectProductReviewApi(reviewId: number): Promise<void> {
  const base = getApiBase();
  const access = getStoredAccessToken();
  if (!access) throw new Error("Non connecté");
  const r = await fetch(`${base}/api/products/reviews/${reviewId}/reject/`, {
    method: "DELETE",
    headers: { ...authHeaders(access) },
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(t.slice(0, 200) || r.statusText);
  }
}

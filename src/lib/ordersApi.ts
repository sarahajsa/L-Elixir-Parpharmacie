import { getApiBase, getStoredAccessToken, authHeaders } from "@/lib/authApi";

export type DjangoOrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "in_transit"
  | "completed"
  | "cancelled";

export type ApiOrderItem = {
  id: number;
  product: number;
  name: string;
  quantity: number;
  price: string;
  image: string;
};

export type ApiShippingAddress = {
  address: string;
  city: string;
  postal_code: string;
  country: string;
};

export type OrderReturnStatus = "none" | "requested" | "received";

export type ApiOrder = {
  id: number;
  user: string;
  customer_email: string;
  customer_name: string;
  payment_method: string;
  tax_price: string;
  shipping_price: string;
  total_price: string;
  status: DjangoOrderStatus;
  paid_at: string | null;
  delivered_at: string | null;
  estimated_delivery_at: string | null;
  driver_phone: string;
  return_requested: boolean;
  return_reason: string;
  return_status?: OrderReturnStatus;
  can_cancel?: boolean;
  created_at: string;
  items: ApiOrderItem[];
  shipping_address: ApiShippingAddress;
};

export function parseOrderList(data: unknown): ApiOrder[] {
  if (Array.isArray(data)) return data as ApiOrder[];
  if (data && typeof data === "object" && "results" in data && Array.isArray((data as { results: unknown }).results)) {
    return (data as { results: ApiOrder[] }).results;
  }
  return [];
}

export async function fetchOrdersApi(): Promise<ApiOrder[]> {
  const base = getApiBase();
  const access = getStoredAccessToken();
  if (!access) throw new Error("Non connecté");
  const r = await fetch(`${base}/api/orders/`, { headers: { ...authHeaders(access) } });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(t.slice(0, 200) || r.statusText);
  }
  return parseOrderList(await r.json());
}

export type CreateOrderPayload = {
  payment_method: string;
  tax_price: string;
  shipping_price: string;
  total_price: string;
  items: { product: number; name: string; quantity: number; price: string; image: string }[];
  shipping_address: ApiShippingAddress;
};

export async function createOrderApi(payload: CreateOrderPayload): Promise<ApiOrder> {
  const base = getApiBase();
  const access = getStoredAccessToken();
  if (!access) throw new Error("Non connecté");
  const r = await fetch(`${base}/api/orders/create/`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(access) },
    body: JSON.stringify(payload),
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(t.slice(0, 400) || r.statusText);
  }
  return (await r.json()) as ApiOrder;
}

export async function patchOrderStatusApi(orderId: number, status: DjangoOrderStatus): Promise<void> {
  const base = getApiBase();
  const access = getStoredAccessToken();
  if (!access) throw new Error("Non connecté");
  const r = await fetch(`${base}/api/orders/${orderId}/status/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders(access) },
    body: JSON.stringify({ status }),
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(t.slice(0, 200) || r.statusText);
  }
}

function formatDjangoError(body: string): string {
  try {
    const j = JSON.parse(body) as { detail?: unknown };
    if (typeof j.detail === "string") return j.detail;
    if (Array.isArray(j.detail)) return JSON.stringify(j.detail);
  } catch {
    /* ignore */
  }
  return body.slice(0, 300) || "Erreur";
}

export async function cancelOrderApi(orderId: number): Promise<ApiOrder> {
  const base = getApiBase();
  const access = getStoredAccessToken();
  if (!access) throw new Error("Non connecté");
  const r = await fetch(`${base}/api/orders/${orderId}/cancel/`, {
    method: "POST",
    headers: { ...authHeaders(access) },
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(formatDjangoError(t));
  }
  return (await r.json()) as ApiOrder;
}

export async function requestOrderReturnApi(orderId: number, reason: string): Promise<ApiOrder> {
  const base = getApiBase();
  const access = getStoredAccessToken();
  if (!access) throw new Error("Non connecté");
  const r = await fetch(`${base}/api/orders/${orderId}/return/`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(access) },
    body: JSON.stringify({ reason }),
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(formatDjangoError(t));
  }
  return (await r.json()) as ApiOrder;
}

export async function fetchPendingReturnsApi(): Promise<ApiOrder[]> {
  const base = getApiBase();
  const access = getStoredAccessToken();
  if (!access) throw new Error("Non connecté");
  const r = await fetch(`${base}/api/orders/returns/pending/`, { headers: { ...authHeaders(access) } });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(t.slice(0, 200) || r.statusText);
  }
  return parseOrderList(await r.json());
}

export async function confirmReturnReceivedApi(orderId: number): Promise<ApiOrder> {
  const base = getApiBase();
  const access = getStoredAccessToken();
  if (!access) throw new Error("Non connecté");
  const r = await fetch(`${base}/api/orders/${orderId}/return/receive/`, {
    method: "POST",
    headers: { ...authHeaders(access) },
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(formatDjangoError(t));
  }
  return (await r.json()) as ApiOrder;
}

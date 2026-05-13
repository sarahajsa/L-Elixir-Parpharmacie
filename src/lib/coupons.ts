import type { ApiOrder } from "@/lib/ordersApi";

export type CouponKind = "FIRST_ORDER" | "LOYALTY_6TH";

export type Coupon = {
  kind: CouponKind;
  title: string;
  description: string;
  discountPercent: number;
  freeShipping: boolean;
  code: string;
};

export function countCompletedOrders(orders: ApiOrder[]): number {
  return orders.filter((o) => o.status === "completed").length;
}

export function getNextOrderCoupons(completedOrdersCount: number): Coupon[] {
  const nextIndex = completedOrdersCount + 1;
  const coupons: Coupon[] = [];

  if (completedOrdersCount === 0) {
    coupons.push({
      kind: "FIRST_ORDER",
      title: "Bienvenue : −10% + livraison gratuite",
      description: "Valable sur votre première commande.",
      discountPercent: 10,
      freeShipping: true,
      code: "WELCOME10",
    });
  }

  if (nextIndex % 6 === 0) {
    coupons.push({
      kind: "LOYALTY_6TH",
      title: "Fidélité : −30% sur votre commande",
      description: "Après 5 commandes livrées, −30% sur la 6ème (et ainsi de suite).",
      discountPercent: 30,
      freeShipping: false,
      code: "LOYAL30",
    });
  }

  return coupons;
}

export function getLoyaltyProgressLabel(completedOrdersCount: number): string {
  if (completedOrdersCount === 0) return "Première commande : −10% + livraison gratuite";
  const mod = completedOrdersCount % 6;
  const remaining = (6 - mod) % 6;
  if (remaining === 0) return "Votre prochaine commande : −30% (fidélité)";
  return `Plus que ${remaining} commande${remaining > 1 ? "s" : ""} pour obtenir −30%`;
}

export function applyCouponsToTotals(params: {
  subtotal: number;
  deliveryFee: number;
  cashTax: number;
  coupons: Coupon[];
}) {
  const { subtotal, cashTax } = params;
  let deliveryFee = params.deliveryFee;

  const bestPercent = Math.max(0, ...params.coupons.map((c) => c.discountPercent));
  const hasFreeShip = params.coupons.some((c) => c.freeShipping);

  if (hasFreeShip) deliveryFee = 0;
  const discountAmount = Math.round((subtotal * bestPercent) / 100 * 100) / 100;
  const total = Math.max(0, subtotal - discountAmount) + deliveryFee + cashTax;

  return { bestPercent, hasFreeShip, discountAmount, deliveryFee, total };
}


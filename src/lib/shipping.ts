/** Seuil et frais alignés sur le panier (livraison gratuite au-delà du seuil). */
export const FREE_SHIPPING_THRESHOLD = 300;
export const STANDARD_DELIVERY_FEE = 20;

export function getDeliveryFee(cartSubtotal: number): number {
  return cartSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
}

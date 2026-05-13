import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useCart } from "@/context/CartContext";
import { formatPrice } from "@/data/products";
import { FREE_SHIPPING_THRESHOLD, getDeliveryFee } from "@/lib/shipping";
import { Button } from "@/components/ui/button";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const CartPage = () => {
  const { items, updateQuantity, removeFromCart, totalPrice, totalItems } = useCart();

  const deliveryFee = getDeliveryFee(totalPrice);

  if (items.length === 0) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <ShoppingBag size={64} className="mx-auto text-muted-foreground/30 mb-6" />
          <h1 className="text-2xl font-serif font-bold text-foreground mb-2">Votre panier est vide</h1>
          <p className="text-muted-foreground mb-6">Ajoutez des produits pour commencer vos achats</p>
          <Link to="/boutique">
            <Button className="rounded-full px-8">Découvrir nos produits</Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-serif font-bold text-foreground mb-8">
          Mon panier <span className="text-muted-foreground text-lg font-normal">({totalItems} articles)</span>
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Items */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => (
              <div key={item.product.id} className="glass-card p-4 flex gap-4 animate-fade-in">
                <Link to={`/produit/${item.product.id}`} className="shrink-0">
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    className="w-24 h-24 rounded-2xl object-cover"
                    loading="lazy"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">{item.product.brand}</p>
                  <Link to={`/produit/${item.product.id}`}>
                    <h3 className="font-medium text-foreground text-sm hover:text-primary transition-colors truncate">{item.product.name}</h3>
                  </Link>
                  <p className="font-bold text-foreground mt-1">{formatPrice(item.product.price)}</p>

                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center bg-muted rounded-full">
                      <button onClick={() => updateQuantity(item.product.id, item.quantity - 1)} className="p-2">
                        <Minus size={14} />
                      </button>
                      <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.product.id, item.quantity + 1)} className="p-2">
                        <Plus size={14} />
                      </button>
                    </div>
                    <button onClick={() => removeFromCart(item.product.id)} className="p-2 text-muted-foreground hover:text-destructive transition-colors">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="glass-card p-6 h-fit sticky top-28">
            <h2 className="font-serif font-bold text-lg text-foreground mb-4">Résumé</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Sous-total</span>
                <span className="font-medium">{formatPrice(totalPrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Livraison</span>
                <span className="font-medium">{deliveryFee === 0 ? "Gratuite" : formatPrice(deliveryFee)}</span>
              </div>
              {deliveryFee > 0 && (
                <p className="text-xs text-primary">
                  Livraison gratuite à partir de {FREE_SHIPPING_THRESHOLD.toLocaleString("fr-FR")} DH
                </p>
              )}
              <div className="border-t border-border pt-3 flex justify-between">
                <span className="font-semibold text-foreground">Total</span>
                <span className="font-bold text-lg text-foreground">{formatPrice(totalPrice + deliveryFee)}</span>
              </div>
            </div>

            {/* Promo code */}
            <div className="mt-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Code promo"
                  className="flex-1 px-4 py-2.5 rounded-xl bg-muted border-none text-sm outline-none focus:ring-2 focus:ring-primary/30"
                />
                <Button variant="outline" size="sm" className="rounded-xl">Appliquer</Button>
              </div>
            </div>

            <Link to="/checkout">
              <Button size="lg" className="w-full mt-6 rounded-full text-base font-semibold shadow-lg">
                Passer la commande
                <ArrowRight size={18} className="ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CartPage;

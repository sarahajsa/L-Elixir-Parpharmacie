import { useState, useEffect } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useCart } from "@/context/CartContext";
import { formatPrice } from "@/data/products";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { CreditCard, Banknote, CheckCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getStoredAccessToken } from "@/lib/authApi";
import { createOrderApi, fetchOrdersApi } from "@/lib/ordersApi";
import { FREE_SHIPPING_THRESHOLD, getDeliveryFee } from "@/lib/shipping";
import { applyCouponsToTotals, countCompletedOrders, getNextOrderCoupons } from "@/lib/coupons";

const CheckoutPage = () => {
  const { items, totalPrice, clearCart } = useCart();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { isAuthenticated, ready, user } = useAuth();

  const [paymentMethod, setPaymentMethod] = useState<"cash" | "card">("cash");
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ prenom: "", nom: "", adresse: "", ville: "", telephone: "", email: "" });
  const [cardForm, setCardForm] = useState({ holder: "", number: "", expiry: "", cvc: "" });
  const [completedOrdersCount, setCompletedOrdersCount] = useState<number | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (!isAuthenticated) {
      toast({ title: "Connexion requise", description: "Connectez-vous pour passer commande.", variant: "destructive" });
      navigate("/connexion");
    }
  }, [ready, isAuthenticated, navigate, toast]);

  useEffect(() => {
    if (!ready || !isAuthenticated) return;
    void (async () => {
      try {
        const list = await fetchOrdersApi();
        setCompletedOrdersCount(countCompletedOrders(list));
      } catch {
        setCompletedOrdersCount(null);
      }
    })();
  }, [ready, isAuthenticated]);

  useEffect(() => {
    if (user?.email) {
      setForm((f) => ({ ...f, email: user.email }));
    }
  }, [user]);

  const baseDeliveryFee = getDeliveryFee(totalPrice);
  const cashTax = paymentMethod === "cash" ? 7 : 0;
  const coupons = getNextOrderCoupons(completedOrdersCount ?? 0);
  const pricing = applyCouponsToTotals({
    subtotal: totalPrice,
    deliveryFee: baseDeliveryFee,
    cashTax,
    coupons,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) return;
    const access = getStoredAccessToken();
    if (!access) {
      toast({ title: "Session expirée", description: "Reconnectez-vous.", variant: "destructive" });
      navigate("/connexion");
      return;
    }

    setSubmitting(true);
    try {
      if (paymentMethod === "card") {
        if (!cardForm.holder || !cardForm.number || !cardForm.expiry || !cardForm.cvc) {
          toast({
            title: "Paiement par carte incomplet",
            description: "Veuillez renseigner les informations de carte.",
            variant: "destructive",
          });
          setSubmitting(false);
          return;
        }
      }

      await createOrderApi({
        payment_method: paymentMethod === "cash" ? "Paiement à la livraison" : "Carte bancaire",
        tax_price: cashTax.toFixed(2),
        shipping_price: pricing.deliveryFee.toFixed(2),
        total_price: pricing.total.toFixed(2),
        items: items.map((i) => {
          const img = typeof i.product.image === "string" ? i.product.image : "";
          return {
            product: i.product.id,
            name: i.product.name,
            quantity: i.quantity,
            price: Number(i.product.price).toFixed(2),
            image: img.length > 200 ? img.slice(0, 200) : img,
          };
        }),
        shipping_address: {
          address: `${form.adresse} — Tél: ${form.telephone} — ${form.prenom} ${form.nom}`,
          city: form.ville,
          postal_code: "00000",
          country: "Maroc",
        },
      });
      setOrderPlaced(true);
      clearCart();
      toast({
        title: "Commande confirmée",
        description: "Merci pour votre achat.",
      });
    } catch (err) {
      toast({
        title: "Erreur commande",
        description: err instanceof Error ? err.message : "Réessayez plus tard.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (orderPlaced) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center animate-fade-in">
          <CheckCircle size={80} className="mx-auto text-primary mb-6" />
          <h1 className="text-3xl font-serif font-bold text-foreground mb-3">Merci pour votre commande !</h1>
          <p className="text-muted-foreground mb-8 max-w-md mx-auto">
            Votre commande a bien été prise en compte. Nous vous contacterons rapidement.
          </p>
          <Button onClick={() => navigate("/")} className="rounded-full px-8">
            Retour à l'accueil
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  if (items.length === 0) {
    navigate("/panier");
    return null;
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-serif font-bold text-foreground mb-8">Finaliser la commande</h1>

        <form onSubmit={(e) => void handleSubmit(e)}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="glass-card p-6">
                <h2 className="font-serif font-bold text-lg text-foreground mb-4">Informations de livraison</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Prénom</label>
                    <input
                      value={form.prenom}
                      onChange={(e) => setForm({ ...form, prenom: e.target.value })}
                      required
                      className="w-full px-4 py-2.5 rounded-xl bg-muted border-none text-sm outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Nom</label>
                    <input
                      value={form.nom}
                      onChange={(e) => setForm({ ...form, nom: e.target.value })}
                      required
                      className="w-full px-4 py-2.5 rounded-xl bg-muted border-none text-sm outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Adresse</label>
                    <input
                      value={form.adresse}
                      onChange={(e) => setForm({ ...form, adresse: e.target.value })}
                      required
                      className="w-full px-4 py-2.5 rounded-xl bg-muted border-none text-sm outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Ville</label>
                    <input
                      value={form.ville}
                      onChange={(e) => setForm({ ...form, ville: e.target.value })}
                      required
                      className="w-full px-4 py-2.5 rounded-xl bg-muted border-none text-sm outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Téléphone</label>
                    <input
                      value={form.telephone}
                      onChange={(e) => setForm({ ...form, telephone: e.target.value })}
                      required
                      type="tel"
                      className="w-full px-4 py-2.5 rounded-xl bg-muted border-none text-sm outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Email</label>
                    <input
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      required
                      type="email"
                      className="w-full px-4 py-2.5 rounded-xl bg-muted border-none text-sm outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                </div>
              </div>

              <div className="glass-card p-6">
                <h2 className="font-serif font-bold text-lg text-foreground mb-4">Mode de paiement</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cash")}
                    className={`p-4 rounded-2xl border-2 text-left transition-all flex items-center gap-3 ${
                      paymentMethod === "cash" ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"
                    }`}
                  >
                    <Banknote size={24} className="text-primary" />
                    <div>
                      <p className="font-medium text-foreground text-sm">Paiement à la livraison</p>
                      <p className="text-xs text-muted-foreground">Espèces (+ taxe de gestion)</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("card")}
                    className={`p-4 rounded-2xl border-2 text-left transition-all flex items-center gap-3 ${
                      paymentMethod === "card" ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"
                    }`}
                  >
                    <CreditCard size={24} className="text-primary" />
                    <div>
                      <p className="font-medium text-foreground text-sm">Carte bancaire</p>
                      <p className="text-xs text-muted-foreground">Visa, Mastercard</p>
                    </div>
                  </button>
                </div>
                {paymentMethod === "card" && (
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="text-sm font-medium text-foreground mb-1.5 block">Nom sur la carte</label>
                      <input
                        value={cardForm.holder}
                        onChange={(e) => setCardForm({ ...cardForm, holder: e.target.value })}
                        required={paymentMethod === "card"}
                        className="w-full px-4 py-2.5 rounded-xl bg-muted border-none text-sm outline-none focus:ring-2 focus:ring-primary/30"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-sm font-medium text-foreground mb-1.5 block">Numéro de carte</label>
                      <input
                        value={cardForm.number}
                        onChange={(e) => setCardForm({ ...cardForm, number: e.target.value })}
                        required={paymentMethod === "card"}
                        className="w-full px-4 py-2.5 rounded-xl bg-muted border-none text-sm outline-none focus:ring-2 focus:ring-primary/30"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1.5 block">Expiration</label>
                      <input
                        value={cardForm.expiry}
                        onChange={(e) => setCardForm({ ...cardForm, expiry: e.target.value })}
                        placeholder="MM/AA"
                        required={paymentMethod === "card"}
                        className="w-full px-4 py-2.5 rounded-xl bg-muted border-none text-sm outline-none focus:ring-2 focus:ring-primary/30"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1.5 block">CVC</label>
                      <input
                        value={cardForm.cvc}
                        onChange={(e) => setCardForm({ ...cardForm, cvc: e.target.value })}
                        required={paymentMethod === "card"}
                        className="w-full px-4 py-2.5 rounded-xl bg-muted border-none text-sm outline-none focus:ring-2 focus:ring-primary/30"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="glass-card p-6 h-fit sticky top-28">
              <h2 className="font-serif font-bold text-lg text-foreground mb-4">Votre commande</h2>
              <div className="space-y-3 mb-4">
                {items.map((item) => (
                  <div key={item.product.id} className="flex justify-between text-sm">
                    <span className="text-muted-foreground truncate mr-2">
                      {item.product.name} × {item.quantity}
                    </span>
                    <span className="font-medium shrink-0">{formatPrice(item.product.price * item.quantity)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-border pt-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Sous-total</span>
                  <span>{formatPrice(totalPrice)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Livraison</span>
                  <span>{pricing.deliveryFee === 0 ? "Gratuite" : formatPrice(pricing.deliveryFee)}</span>
                </div>
                {pricing.deliveryFee > 0 && (
                  <p className="text-xs text-primary">
                    Gratuite dès {FREE_SHIPPING_THRESHOLD.toLocaleString("fr-FR")} DH d’achat
                  </p>
                )}
                {pricing.discountAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Remise ({pricing.bestPercent}%)</span>
                    <span className="text-primary font-semibold">−{formatPrice(pricing.discountAmount)}</span>
                  </div>
                )}
                {cashTax > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Taxe paiement à la livraison</span>
                    <span>{formatPrice(cashTax)}</span>
                  </div>
                )}
                <div className="border-t border-border pt-2 flex justify-between">
                  <span className="font-bold text-foreground">Total</span>
                  <span className="font-bold text-lg">{formatPrice(pricing.total)}</span>
                </div>
              </div>
              <Button type="submit" size="lg" disabled={submitting} className="w-full mt-6 rounded-full text-base font-semibold shadow-lg">
                {submitting ? "Envoi…" : "Confirmer la commande"}
              </Button>
            </div>
          </div>
        </form>
      </main>
      <Footer />
    </div>
  );
};

export default CheckoutPage;

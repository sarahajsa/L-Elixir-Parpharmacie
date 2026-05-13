import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";
import { formatPrice } from "@/data/products";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import OrderInvoiceDialog, { type InvoiceData } from "@/components/OrderInvoiceDialog";
import {
  type ApiOrder,
  type DjangoOrderStatus,
  cancelOrderApi,
  fetchOrdersApi,
  requestOrderReturnApi,
} from "@/lib/ordersApi";
import { Package, Phone, Truck, XCircle, RotateCcw, Calendar } from "lucide-react";

const statusLabels: Record<DjangoOrderStatus, string> = {
  pending: "En attente",
  processing: "En préparation",
  shipped: "Expédiée",
  in_transit: "En livraison",
  completed: "Livrée",
  cancelled: "Annulée",
};

const MyOrdersPage = () => {
  const { isAuthenticated, ready } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [returnOpenId, setReturnOpenId] = useState<number | null>(null);
  const [returnText, setReturnText] = useState("");
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [invoice, setInvoice] = useState<InvoiceData | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchOrdersApi();
      setOrders(list);
    } catch (e) {
      toast({
        title: "Erreur",
        description: e instanceof Error ? e.message : "Impossible de charger les commandes",
        variant: "destructive",
      });
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (!ready) return;
    if (!isAuthenticated) {
      navigate("/connexion");
      return;
    }
    void load();
  }, [ready, isAuthenticated, navigate, load]);

  const onCancel = async (o: ApiOrder) => {
    if (o.can_cancel === false) {
      toast({ title: "Annulation impossible", description: "Délai dépassé ou statut incompatible.", variant: "destructive" });
      return;
    }
    if (!confirm(`Annuler la commande n°${o.id} ?`)) return;
    try {
      await cancelOrderApi(o.id);
      toast({ title: "Commande annulée", description: "Le stock a été rétabli si nécessaire." });
      await load();
    } catch (e) {
      toast({
        title: "Annulation refusée",
        description: e instanceof Error ? e.message : "Erreur",
        variant: "destructive",
      });
    }
  };

  const onReturn = async (orderId: number) => {
    if (returnText.trim().length < 5) {
      toast({ title: "Précisez la raison", description: "Au moins 5 caractères.", variant: "destructive" });
      return;
    }
    try {
      await requestOrderReturnApi(orderId, returnText.trim());
      toast({ title: "Demande enregistrée", description: "Notre équipe vous contactera." });
      setReturnOpenId(null);
      setReturnText("");
      await load();
    } catch (e) {
      toast({
        title: "Erreur",
        description: e instanceof Error ? e.message : "Réessayez plus tard",
        variant: "destructive",
      });
    }
  };

  const openInvoice = (o: ApiOrder) => {
    const addr = `${o.shipping_address.address}, ${o.shipping_address.postal_code} ${o.shipping_address.city}, ${o.shipping_address.country}`;
    setInvoice({
      orderId: o.id,
      createdAt: new Date(o.created_at).toLocaleString("fr-FR"),
      statusLabel: statusLabels[o.status as DjangoOrderStatus] ?? o.status,
      customerName: o.customer_name,
      customerEmail: o.customer_email,
      paymentMethod: o.payment_method,
      shippingAddress: addr,
      shippingFee: parseFloat(o.shipping_price ?? "0"),
      cashTax: parseFloat(o.tax_price ?? "0"),
      lines: o.items.map((it) => ({ id: it.id, name: it.name, quantity: it.quantity, unitPrice: parseFloat(it.price) })),
      totalPaid: parseFloat(o.total_price),
    });
    setInvoiceOpen(true);
  };

  if (!ready || !isAuthenticated) {
    return (
      <div className="min-h-screen">
        <Header />
        <main className="container mx-auto px-4 py-20 text-center text-muted-foreground">Chargement…</main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 py-10 max-w-3xl">
        <h1 className="text-3xl font-serif font-bold text-foreground mb-2">Mes commandes</h1>
        <p className="text-muted-foreground text-sm mb-8">
          Annulation possible jusqu’à 24 h avant la livraison prévue (sauf expédition déjà lancée).{" "}
          <strong className="text-foreground">Retour : uniquement après livraison</strong> (commande au statut « Livrée »).
        </p>

        {loading ? (
          <p className="text-muted-foreground">Chargement…</p>
        ) : orders.length === 0 ? (
          <div className="glass-card p-10 text-center rounded-2xl">
            <Package className="mx-auto text-muted-foreground mb-3" size={40} />
            <p className="text-foreground font-medium">Aucune commande pour le moment</p>
            <Link to="/boutique">
              <Button className="mt-4 rounded-full">Découvrir la boutique</Button>
            </Link>
          </div>
        ) : (
          <ul className="space-y-4">
            {orders.map((o) => {
              const returnState = o.return_status ?? (o.return_requested ? "requested" : "none");
              return (
              <li key={o.id} className="glass-card rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-foreground">Commande n°{o.id}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                      <Calendar size={12} />
                      {new Date(o.created_at).toLocaleDateString("fr-FR", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                    {o.estimated_delivery_at && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Livraison estimée :{" "}
                        {new Date(o.estimated_delivery_at).toLocaleString("fr-FR", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    )}
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary">
                    {statusLabels[o.status] ?? o.status}
                  </span>
                </div>

                <ul className="text-sm space-y-1 border-t border-border pt-3">
                  {o.items.map((it) => (
                    <li key={it.id} className="flex justify-between gap-2">
                      <span className="text-muted-foreground truncate">
                        {it.name} × {it.quantity}
                      </span>
                      <span className="font-medium shrink-0">{formatPrice(parseFloat(it.price) * it.quantity)}</span>
                    </li>
                  ))}
                </ul>
                <p className="flex justify-between text-sm font-bold border-t border-border pt-2">
                  <span>Total</span>
                  <span>{formatPrice(parseFloat(o.total_price))}</span>
                </p>

                <div className="flex flex-wrap gap-2 pt-2">
                  <Button type="button" size="sm" variant="outline" className="rounded-xl" onClick={() => openInvoice(o)}>
                    Voir la facture
                  </Button>
                  {o.status === "in_transit" && o.driver_phone && (
                    <a href={`tel:${o.driver_phone.replace(/\s/g, "")}`}>
                      <Button type="button" size="sm" variant="outline" className="rounded-xl gap-1">
                        <Phone size={14} />
                        Contacter le livreur
                      </Button>
                    </a>
                  )}
                  {o.status === "in_transit" && !o.driver_phone && (
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Truck size={14} />
                      Livraison en cours — numéro livreur bientôt disponible
                    </span>
                  )}
                  {(o.can_cancel !== false &&
                    o.status !== "cancelled" &&
                    o.status !== "completed" &&
                    o.status !== "shipped" &&
                    o.status !== "in_transit") && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="rounded-xl text-destructive border-destructive/30 hover:bg-destructive/10"
                      onClick={() => void onCancel(o)}
                    >
                      <XCircle size={14} className="mr-1" />
                      Annuler
                    </Button>
                  )}
                  {o.status === "completed" && returnState !== "received" && !o.return_requested && (
                      <Button type="button" size="sm" variant="secondary" className="rounded-xl" onClick={() => setReturnOpenId(o.id)}>
                        <RotateCcw size={14} className="mr-1" />
                        Demander un retour
                      </Button>
                    )}
                  {o.return_requested && returnState === "requested" && (
                    <p className="text-xs text-amber-700 dark:text-amber-400 w-full">
                      Retour : demande enregistrée — en attente de réception par le magasin (visible dans Gestion du stock).
                    </p>
                  )}
                  {returnState === "received" && (
                    <p className="text-xs text-muted-foreground w-full">Retour clôturé — produits réintégrés au stock.</p>
                  )}
                </div>

                {returnOpenId === o.id && (
                  <div className="mt-3 p-3 rounded-xl bg-muted/50 space-y-2">
                    <label className="text-xs font-medium">Motif du retour</label>
                    <textarea
                      value={returnText}
                      onChange={(e) => setReturnText(e.target.value)}
                      className="w-full min-h-[80px] rounded-xl bg-background border border-border p-2 text-sm"
                      placeholder="Décrivez le problème (produit endommagé, erreur, etc.)"
                    />
                    <div className="flex gap-2">
                      <Button type="button" size="sm" className="rounded-xl" onClick={() => void onReturn(o.id)}>
                        Envoyer la demande
                      </Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => setReturnOpenId(null)}>
                        Fermer
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            );
            })}
          </ul>
        )}
      </main>
      <Footer />

      <OrderInvoiceDialog
        open={invoiceOpen}
        onOpenChange={(o) => {
          setInvoiceOpen(o);
          if (!o) setInvoice(null);
        }}
        invoice={invoice}
      />
    </div>
  );
};

export default MyOrdersPage;

import { useCallback, useEffect, useState } from "react";
import { useAdmin, type AdminOrder } from "@/context/AdminContext";
import { useAuth } from "@/context/AuthContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Eye, ShoppingCart, RefreshCw } from "lucide-react";
import { formatPrice } from "@/data/products";
import { useToast } from "@/hooks/use-toast";
import OrderInvoiceDialog, { type InvoiceData } from "@/components/OrderInvoiceDialog";
import {
  type ApiOrder,
  type DjangoOrderStatus,
  fetchOrdersApi,
  patchOrderStatusApi,
} from "@/lib/ordersApi";

const apiStatusConfig: Record<DjangoOrderStatus, { label: string; color: string }> = {
  pending: { label: "En attente", color: "bg-gold/10 text-gold" },
  processing: { label: "En traitement", color: "bg-lavender text-lavender-dark" },
  shipped: { label: "Expédiée", color: "bg-primary/10 text-primary" },
  in_transit: { label: "En livraison", color: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
  completed: { label: "Terminée / livrée", color: "bg-primary text-primary-foreground" },
  cancelled: { label: "Annulée", color: "bg-destructive/10 text-destructive" },
};

const nextApiStatus: Partial<Record<DjangoOrderStatus, DjangoOrderStatus>> = {
  pending: "processing",
  processing: "shipped",
  shipped: "in_transit",
  in_transit: "completed",
};

const legacyStatusConfig: Record<AdminOrder["statut"], { label: string; color: string }> = {
  EN_ATTENTE: { label: "En attente", color: "bg-gold/10 text-gold" },
  EN_PREPARATION: { label: "En préparation", color: "bg-lavender text-lavender-dark" },
  EXPEDIEE: { label: "Expédiée", color: "bg-primary/10 text-primary" },
  LIVREE: { label: "Livrée", color: "bg-primary text-primary-foreground" },
  ANNULEE: { label: "Annulée", color: "bg-destructive/10 text-destructive" },
};

const nextLegacy: Record<AdminOrder["statut"], AdminOrder["statut"] | null> = {
  EN_ATTENTE: "EN_PREPARATION",
  EN_PREPARATION: "EXPEDIEE",
  EXPEDIEE: "LIVREE",
  LIVREE: null,
  ANNULEE: null,
};

function mapApiOrder(o: ApiOrder) {
  return {
    id: o.id,
    clientNom: o.customer_name,
    clientEmail: o.customer_email,
    date: o.created_at.slice(0, 10),
    montantTotal: parseFloat(o.total_price),
    paiement: o.payment_method,
    adresseLivraison: `${o.shipping_address.address}, ${o.shipping_address.postal_code} ${o.shipping_address.city}, ${o.shipping_address.country}`,
    shippingFee: parseFloat(o.shipping_price ?? "0"),
    cashTax: parseFloat(o.tax_price ?? "0"),
    lignes: o.items.map((i) => ({
      productId: i.product,
      productName: i.name,
      quantite: i.quantity,
      prixUnitaire: parseFloat(i.price),
    })),
    apiStatus: o.status as DjangoOrderStatus,
    createdAt: o.created_at,
  };
}

const AdminOrders = () => {
  const { orders: localOrders, updateOrderStatus } = useAdmin();
  const { user } = useAuth();
  const { toast } = useToast();
  const [filter, setFilter] = useState<"all" | string>("all");
  const [selected, setSelected] = useState<ReturnType<typeof mapApiOrder> | AdminOrder | null>(null);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [invoice, setInvoice] = useState<InvoiceData | null>(null);

  const [apiRows, setApiRows] = useState<ReturnType<typeof mapApiOrder>[]>([]);
  const [loadingApi, setLoadingApi] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const isStaff = !!user?.is_staff;

  const loadApi = useCallback(async () => {
    if (!isStaff) return;
    setLoadingApi(true);
    setApiError(null);
    try {
      const list = await fetchOrdersApi();
      setApiRows(list.map(mapApiOrder));
    } catch (e) {
      setApiError(e instanceof Error ? e.message : "Erreur chargement");
      setApiRows([]);
    } finally {
      setLoadingApi(false);
    }
  }, [isStaff]);

  useEffect(() => {
    void loadApi();
  }, [loadApi]);

  const useApi = isStaff && !apiError;
  const displayApi = useApi ? apiRows : [];
  const displayLocal = !isStaff ? localOrders : [];

  const filteredApi = displayApi.filter((o) => filter === "all" || o.apiStatus === filter);
  const filteredLocal = displayLocal.filter((o) => filter === "all" || o.statut === filter);

  const advanceApi = async (o: ReturnType<typeof mapApiOrder>) => {
    const next = nextApiStatus[o.apiStatus];
    if (!next) return;
    try {
      await patchOrderStatusApi(o.id, next);
      toast({ title: `Commande #${o.id}`, description: `Statut → ${apiStatusConfig[next].label}` });
      await loadApi();
    } catch (e) {
      toast({
        title: "Erreur",
        description: e instanceof Error ? e.message : "Mise à jour impossible",
        variant: "destructive",
      });
    }
  };

  const cancelApi = async (o: ReturnType<typeof mapApiOrder>) => {
    if (!confirm(`Annuler la commande #${o.id} ?`)) return;
    try {
      await patchOrderStatusApi(o.id, "cancelled");
      toast({ title: `Commande #${o.id} annulée` });
      await loadApi();
    } catch (e) {
      toast({ title: "Erreur", variant: "destructive", description: String(e) });
    }
  };

  const advanceLocal = (o: AdminOrder) => {
    const next = nextLegacy[o.statut];
    if (!next) return;
    updateOrderStatus(o.id, next);
    toast({ title: `Commande #${o.id}`, description: `Statut → ${legacyStatusConfig[next].label}` });
  };

  const cancelLocal = (o: AdminOrder) => {
    if (confirm(`Annuler la commande #${o.id} ?`)) {
      updateOrderStatus(o.id, "ANNULEE");
      toast({ title: `Commande #${o.id} annulée` });
    }
  };

  const openInvoice = (o: ReturnType<typeof mapApiOrder> | AdminOrder) => {
    if ("apiStatus" in o) {
      const statusLabel = apiStatusConfig[o.apiStatus]?.label ?? o.apiStatus;
      setInvoice({
        orderId: o.id,
        createdAt: o.createdAt ? new Date(o.createdAt).toLocaleString("fr-FR") : o.date,
        statusLabel,
        customerName: o.clientNom,
        customerEmail: o.clientEmail,
        paymentMethod: o.paiement,
        shippingAddress: o.adresseLivraison,
        shippingFee: o.shippingFee,
        cashTax: o.cashTax,
        lines: o.lignes.map((l) => ({ name: l.productName, quantity: l.quantite, unitPrice: l.prixUnitaire, id: `${o.id}-${l.productId}` })),
        totalPaid: o.montantTotal,
      });
      setInvoiceOpen(true);
      return;
    }
    const statusLabel = legacyStatusConfig[o.statut]?.label ?? o.statut;
    setInvoice({
      orderId: o.id,
      createdAt: o.date,
      statusLabel,
      customerName: o.clientNom,
      customerEmail: o.clientEmail,
      paymentMethod: o.paiement,
      shippingAddress: o.adresseLivraison,
      lines: o.lignes.map((l, i) => ({ name: l.productName, quantity: l.quantite, unitPrice: l.prixUnitaire, id: `${o.id}-${i}` })),
      totalPaid: o.montantTotal,
    });
    setInvoiceOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-bold">Gestion des commandes</h1>
          <p className="text-muted-foreground mt-2">Suivi et traitement des commandes clients</p>
        </div>
        {isStaff && (
          <Button type="button" variant="outline" className="rounded-xl gap-2" onClick={() => void loadApi()} disabled={loadingApi}>
            <RefreshCw size={16} className={loadingApi ? "animate-spin" : ""} />
            Actualiser
          </Button>
        )}
      </div>

      {apiError && isStaff && (
        <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">
          API commandes : {apiError}. Vérifiez la connexion et vos droits (is_staff).
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant={filter === "all" ? "default" : "outline"} onClick={() => setFilter("all")} className="rounded-xl">
          Toutes
        </Button>
        {isStaff
          ? (Object.keys(apiStatusConfig) as DjangoOrderStatus[]).map((k) => (
              <Button key={k} size="sm" variant={filter === k ? "default" : "outline"} onClick={() => setFilter(k)} className="rounded-xl">
                {apiStatusConfig[k].label} ({displayApi.filter((o) => o.apiStatus === k).length})
              </Button>
            ))
          : (Object.keys(legacyStatusConfig) as AdminOrder["statut"][]).map((k) => (
              <Button key={k} size="sm" variant={filter === k ? "default" : "outline"} onClick={() => setFilter(k)} className="rounded-xl">
                {legacyStatusConfig[k].label} ({displayLocal.filter((o) => o.statut === k).length})
              </Button>
            ))}
      </div>

      <Card className="rounded-2xl border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr className="text-left">
                <th className="p-4 font-medium">Commande</th>
                <th className="p-4 font-medium">Client</th>
                <th className="p-4 font-medium">Date</th>
                <th className="p-4 font-medium">Montant</th>
                <th className="p-4 font-medium">Paiement</th>
                <th className="p-4 font-medium">Statut</th>
                <th className="p-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isStaff &&
                filteredApi.map((o) => (
                  <tr key={o.id} className="border-t border-border/30 hover:bg-muted/30 transition-colors">
                    <td className="p-4 font-bold">#{o.id}</td>
                    <td className="p-4">
                      <p className="font-medium">{o.clientNom}</p>
                      <p className="text-xs text-muted-foreground">{o.clientEmail}</p>
                    </td>
                    <td className="p-4 text-muted-foreground">{o.date}</td>
                    <td className="p-4 font-semibold">{formatPrice(o.montantTotal)}</td>
                    <td className="p-4">
                      <span className="text-xs px-2 py-1 rounded-full bg-muted">{o.paiement}</span>
                    </td>
                    <td className="p-4">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${apiStatusConfig[o.apiStatus]?.color ?? "bg-muted text-foreground"}`}
                      >
                        {apiStatusConfig[o.apiStatus]?.label ?? o.apiStatus}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="inline-flex gap-1 flex-wrap justify-end">
                        <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg" onClick={() => setSelected(o)}>
                          <Eye size={14} />
                        </Button>
                        <Button size="sm" variant="outline" className="rounded-lg h-8" onClick={() => openInvoice(o)}>
                          Facture
                        </Button>
                        {nextApiStatus[o.apiStatus] && (
                          <Button size="sm" variant="outline" className="rounded-lg h-8" onClick={() => void advanceApi(o)}>
                            → {apiStatusConfig[nextApiStatus[o.apiStatus]!].label}
                          </Button>
                        )}
                        {o.apiStatus !== "completed" && o.apiStatus !== "cancelled" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 rounded-lg text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => void cancelApi(o)}
                          >
                            Annuler
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

              {!isStaff &&
                filteredLocal.map((o) => (
                  <tr key={o.id} className="border-t border-border/30 hover:bg-muted/30 transition-colors">
                    <td className="p-4 font-bold">#{o.id}</td>
                    <td className="p-4">
                      <p className="font-medium">{o.clientNom}</p>
                      <p className="text-xs text-muted-foreground">{o.clientEmail}</p>
                    </td>
                    <td className="p-4 text-muted-foreground">{o.date}</td>
                    <td className="p-4 font-semibold">{formatPrice(o.montantTotal)}</td>
                    <td className="p-4">
                      <span className="text-xs px-2 py-1 rounded-full bg-muted">{o.paiement}</span>
                    </td>
                    <td className="p-4">
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${legacyStatusConfig[o.statut].color}`}>
                        {legacyStatusConfig[o.statut].label}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="inline-flex gap-1">
                        <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg" onClick={() => setSelected(o)}>
                          <Eye size={14} />
                        </Button>
                        <Button size="sm" variant="outline" className="rounded-lg h-8" onClick={() => openInvoice(o)}>
                          Facture
                        </Button>
                        {nextLegacy[o.statut] && (
                          <Button size="sm" variant="outline" className="rounded-lg h-8" onClick={() => advanceLocal(o)}>
                            → {legacyStatusConfig[nextLegacy[o.statut]!].label}
                          </Button>
                        )}
                        {o.statut !== "LIVREE" && o.statut !== "ANNULEE" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 rounded-lg text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => cancelLocal(o)}
                          >
                            Annuler
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

              {isStaff && filteredApi.length === 0 && !loadingApi && (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-muted-foreground">
                    <ShoppingCart size={32} className="mx-auto mb-2 opacity-40" /> Aucune commande en base
                  </td>
                </tr>
              )}
              {!isStaff && filteredLocal.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-muted-foreground">
                    <ShoppingCart size={32} className="mx-auto mb-2 opacity-40" /> Aucune commande (démo)
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          {selected && "apiStatus" in selected && (
            <>
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl">Commande #{selected.id}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-muted/50">
                  <div>
                    <p className="text-xs uppercase text-muted-foreground">Client</p>
                    <p className="font-medium">{selected.clientNom}</p>
                    <p className="text-xs">{selected.clientEmail}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase text-muted-foreground">Livraison</p>
                    <p className="text-sm">{selected.adresseLivraison}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase text-muted-foreground">Date</p>
                    <p className="font-medium">{selected.date}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase text-muted-foreground">Paiement</p>
                    <p className="font-medium">{selected.paiement}</p>
                  </div>
                </div>
                <div>
                  <h4 className="font-serif font-semibold mb-2">Articles</h4>
                  <div className="space-y-2">
                    {selected.lignes.map((l, i) => (
                      <div key={i} className="flex justify-between p-3 rounded-xl bg-card border border-border/50">
                        <div>
                          <p className="text-sm font-medium">{l.productName}</p>
                          <p className="text-xs text-muted-foreground">
                            Qté: {l.quantite} × {formatPrice(l.prixUnitaire)}
                          </p>
                        </div>
                        <p className="font-bold">{formatPrice(l.quantite * l.prixUnitaire)}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex justify-between p-4 rounded-2xl gradient-pink">
                  <span className="font-serif text-lg">Total</span>
                  <span className="font-serif text-lg font-bold">{formatPrice(selected.montantTotal)}</span>
                </div>
              </div>
            </>
          )}
          {selected && !("apiStatus" in selected) && (
            <>
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl">Commande #{selected.id}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-muted/50">
                  <div>
                    <p className="text-xs uppercase text-muted-foreground">Client</p>
                    <p className="font-medium">{selected.clientNom}</p>
                    <p className="text-xs">{selected.clientEmail}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase text-muted-foreground">Adresse</p>
                    <p className="text-sm">{selected.adresseLivraison}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase text-muted-foreground">Date</p>
                    <p className="font-medium">{selected.date}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase text-muted-foreground">Paiement</p>
                    <p className="font-medium">{selected.paiement}</p>
                  </div>
                </div>
                <div>
                  <h4 className="font-serif font-semibold mb-2">Articles</h4>
                  <div className="space-y-2">
                    {selected.lignes.map((l, i) => (
                      <div key={i} className="flex justify-between p-3 rounded-xl bg-card border border-border/50">
                        <div>
                          <p className="text-sm font-medium">{l.productName}</p>
                          <p className="text-xs text-muted-foreground">
                            Qté: {l.quantite} × {formatPrice(l.prixUnitaire)}
                          </p>
                        </div>
                        <p className="font-bold">{formatPrice(l.quantite * l.prixUnitaire)}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex justify-between p-4 rounded-2xl gradient-pink">
                  <span className="font-serif text-lg">Total</span>
                  <span className="font-serif text-lg font-bold">{formatPrice(selected.montantTotal)}</span>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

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

export default AdminOrders;

import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAdmin } from "@/context/AdminContext";
import { useAuth } from "@/context/AuthContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Settings2,
  History,
  ScanBarcode,
  ShoppingCart,
  Truck,
  RotateCcw,
  RefreshCw,
  Package,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatPrice, type Product } from "@/data/products";
import BarcodeScannerDialog from "@/components/BarcodeScannerDialog";
import { fetchProductByBarcode, fetchProductsApi, patchProductStockApi, type ApiProduct } from "@/lib/api";
import {
  type ApiOrder,
  confirmReturnReceivedApi,
  fetchOrdersApi,
  fetchPendingReturnsApi,
} from "@/lib/ordersApi";
import { getStoredAccessToken } from "@/lib/authApi";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

const resolveImage = (p: Pick<Product, "image">) => {
  if (!p.image) return "";
  return p.image.startsWith("http") ? p.image : `${API_BASE_URL}${p.image}`;
};

const djangoStatusFr: Record<string, string> = {
  pending: "En attente",
  processing: "En préparation",
  shipped: "Expédiée",
  in_transit: "En livraison",
  completed: "Livrée",
  cancelled: "Annulée",
};

type AdminProductRow = Product & { stock: number; seuilAlerte: number; supplierId?: number };

type ScanHit =
  | { code: string; source: "local"; product: AdminProductRow }
  | { code: string; source: "api"; product: Product };

function returnBadgeLabel(o: ApiOrder): string | null {
  const st = o.return_status ?? (o.return_requested ? "requested" : "none");
  if (st === "received") return "Retour traité";
  if (o.return_requested && st === "requested") return "Retour demandé";
  return null;
}

const AdminStock = () => {
  const { adminProducts, movements, updateProduct, addProduct, deliveries, isAdmin } = useAdmin();
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const location = useLocation();
  const linkBase = useMemo(() => (location.pathname.startsWith("/admin") ? "/admin" : ""), [location.pathname]);

  const hasJwt = !!getStoredAccessToken();
  const djangoStaff = user?.is_staff === true;
  /** Commandes + retours API : JWT + compte marqué staff côté Django (le login magasin admin/admin123 seul ne suffit pas). */
  const canLoadOrdersApi = hasJwt && djangoStaff;
  /** Produits : lecture publique API; écriture stock : staff uniquement. */
  // Correction : l'interface gestion stock (shell stock) se connecte en mode démo via AdminContext.
  // Donc le JWT SimpleJWT n'est pas forcément présent. Pour que les modifs de stock
  // fonctionnent (et ne renvoient pas une erreur HTML), on active l'API seulement si un JWT est réellement stocké.
  const canManageProductsApi = hasJwt && djangoStaff;

  const [apiProducts, setApiProducts] = useState<ApiProduct[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);

  const [open, setOpen] = useState(false);
  const [productId, setProductId] = useState<number>(adminProducts[0]?.id ?? 1);
  const [delta, setDelta] = useState(0);
  const [motif, setMotif] = useState("");

  const [scanOpen, setScanOpen] = useState(false);
  const [resultOpen, setResultOpen] = useState(false);
  const [scanHit, setScanHit] = useState<ScanHit | null>(null);
  const [scanAddQty, setScanAddQty] = useState(1);

  const [clientOrdersApi, setClientOrdersApi] = useState<ApiOrder[]>([]);
  const [pendingReturns, setPendingReturns] = useState<ApiOrder[]>([]);
  const [apiLoading, setApiLoading] = useState(false);

  const loadProductsApi = useCallback(async () => {
    setProductsLoading(true);
    try {
      const list = await fetchProductsApi();
      setApiProducts(list);
      if (list.length && !list.some((p) => p.id === productId)) {
        setProductId(list[0]!.id);
      }
    } catch (e) {
      setApiProducts([]);
      toast({
        title: "Produits (API)",
        description: e instanceof Error ? e.message : "Impossible de charger les produits",
        variant: "destructive",
      });
    } finally {
      setProductsLoading(false);
    }
  }, [productId, toast]);

  const loadStockApiData = useCallback(async () => {
    if (!canLoadOrdersApi) {
      setClientOrdersApi([]);
      setPendingReturns([]);
      return;
    }
    setApiLoading(true);
    try {
      const [orders, returns] = await Promise.all([fetchOrdersApi(), fetchPendingReturnsApi()]);
      const sorted = [...orders].sort((a, b) => {
        const ap = a.return_requested && (a.return_status ?? "requested") === "requested" ? 1 : 0;
        const bp = b.return_requested && (b.return_status ?? "requested") === "requested" ? 1 : 0;
        return bp - ap;
      });
      setClientOrdersApi(sorted.slice(0, 40));
      setPendingReturns(returns);
    } catch (e) {
      setClientOrdersApi([]);
      setPendingReturns([]);
      toast({
        title: "API commandes / retours",
        description: e instanceof Error ? e.message : "JWT expiré, Django arrêté, ou compte sans droit staff.",
        variant: "destructive",
      });
    } finally {
      setApiLoading(false);
    }
  }, [canLoadOrdersApi, toast]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    void loadStockApiData();
  }, [loadStockApiData]);

  useEffect(() => {
    void loadProductsApi();
  }, [loadProductsApi]);

  const displayProducts: AdminProductRow[] = useMemo(() => {
    // Toujours préférer la source API pour le catalogue (cohérent avec Django).
    // On n’utilise le seed local que si l’API n’a jamais chargé.
    if (apiProducts.length > 0) {
      return apiProducts.map((p) => ({
        ...(p as Product),
        stock: typeof p.count_in_stock === "number" ? p.count_in_stock : 0,
        seuilAlerte: 10,
      }));
    }
    return adminProducts;
  }, [adminProducts, apiProducts]);

  const totalStock = displayProducts.reduce((s, p) => s + p.stock, 0);
  const totalEntrees = movements.filter((m) => m.type === "ENTREE").reduce((s, m) => s + m.quantity, 0);
  const totalSorties = movements.filter((m) => m.type === "SORTIE").reduce((s, m) => s + m.quantity, 0);

  const submitAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    const product = displayProducts.find((p) => p.id === productId);
    if (!product) return;
    const next = Math.max(0, product.stock + delta);
    if (canManageProductsApi) {
      void (async () => {
        try {
          await patchProductStockApi(productId, next);
          toast({ title: "Stock ajusté", description: `${product.name}: ${delta > 0 ? "+" : ""}${delta}` });
          await loadProductsApi();
        } catch (e) {
          toast({ title: "Erreur", description: e instanceof Error ? e.message : "Mise à jour impossible", variant: "destructive" });
        }
      })();
    } else {
      updateProduct(productId, { stock: next });
      toast({ title: "Stock ajusté ✨", description: `${product.name}: ${delta > 0 ? "+" : ""}${delta}` });
    }
    setOpen(false);
    setDelta(0);
    setMotif("");
  };

  const normalizeCode = (c: string) => c.replace(/\s/g, "");

  const handleDecoded = async (raw: string) => {
    const code = normalizeCode(raw);
    const local = displayProducts.find((p) => normalizeCode(p.barcode ?? "") === code);
    if (local) {
      setScanHit({ code, source: "local", product: local });
      setScanAddQty(1);
      setResultOpen(true);
      return;
    }
    const apiProduct = await fetchProductByBarcode(code);
    if (apiProduct) {
      setScanHit({ code, source: "api", product: apiProduct });
      setScanAddQty(1);
      setResultOpen(true);
      return;
    }
    toast({
      title: "Code non reconnu",
      description: "Aucun produit avec ce code en caisse locale ni dans la base API.",
      variant: "destructive",
    });
  };

  const applyLocalStockAdd = () => {
    if (!scanHit || scanHit.source !== "local") return;
    const p = scanHit.product;
    const q = Math.max(0, Math.floor(scanAddQty));
    if (q === 0) {
      toast({ title: "Prix affiché", description: `${p.name} — ${formatPrice(p.price)}` });
      setResultOpen(false);
      return;
    }
    const next = p.stock + q;
    if (canManageProductsApi) {
      void (async () => {
        try {
          await patchProductStockApi(p.id, next);
          toast({ title: "Stock mis à jour", description: `${p.name} +${q} unités · ${formatPrice(p.price)}` });
          await loadProductsApi();
        } catch (e) {
          toast({ title: "Erreur", description: e instanceof Error ? e.message : "Mise à jour impossible", variant: "destructive" });
        }
      })();
    } else {
      updateProduct(p.id, { stock: next, inStock: true });
      toast({ title: "Stock mis à jour", description: `${p.name} +${q} unités · ${formatPrice(p.price)}` });
    }
    setResultOpen(false);
  };

  const importApiProduct = () => {
    if (!scanHit || scanHit.source !== "api") return;
    const p = scanHit.product;
    const q = Math.max(0, Math.floor(scanAddQty));
    if (canManageProductsApi) {
      toast({ title: "Déjà en base", description: "Ce produit existe déjà côté boutique. Ajustez son stock si besoin." });
      setResultOpen(false);
      return;
    }
    addProduct({
      name: p.name,
      brand: p.brand,
      category: p.category,
      price: p.price,
      oldPrice: p.oldPrice,
      image: resolveImage(p) || p.image,
      description: p.description,
      ingredients: p.ingredients,
      stock: q,
      seuilAlerte: 10,
      barcode: p.barcode ?? scanHit.code,
      rating: p.rating,
      reviews: p.reviews,
      inStock: q > 0,
      badge: p.badge,
    });
    toast({ title: "Produit importé", description: `${p.name} ajouté au suivi (${q} u.)` });
    setResultOpen(false);
  };

  const onReceiveReturn = async (orderId: number) => {
    if (
      !confirm(
        "Confirmer la réception du retour ? Les quantités seront réintégrées au stock de la base Django (count_in_stock)."
      )
    )
      return;
    try {
      await confirmReturnReceivedApi(orderId);
      toast({ title: "Retour réceptionné", description: "Stock boutique mis à jour côté API." });
      await loadStockApiData();
    } catch (e) {
      toast({
        title: "Erreur",
        description: e instanceof Error ? e.message : "Action impossible",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-bold">Gestion du stock</h1>
          <p className="text-muted-foreground mt-2">
            Stock magasin, commandes clients, achats fournisseurs et retours.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" className="rounded-xl" onClick={() => setScanOpen(true)}>
            <ScanBarcode size={16} className="mr-2" />
            Scanner (caméra)
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-xl">
                <Settings2 size={16} className="mr-2" /> Ajuster le stock
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl">Ajustement manuel</DialogTitle>
              </DialogHeader>
              <form onSubmit={submitAdjust} className="space-y-4">
                <div className="space-y-2">
                  <Label>Produit</Label>
                  <select
                    value={productId}
                    onChange={(e) => setProductId(+e.target.value)}
                    className="w-full h-10 rounded-xl border border-input px-3 text-sm bg-background"
                  >
                    {(displayProducts.length ? displayProducts : adminProducts).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (stock: {p.stock})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Variation (positif = entrée, négatif = sortie)</Label>
                  <Input type="number" value={delta} onChange={(e) => setDelta(+e.target.value)} required className="rounded-xl" />
                </div>
                <div className="space-y-2">
                  <Label>Motif</Label>
                  <Input value={motif} onChange={(e) => setMotif(e.target.value)} placeholder="Perte, casse, inventaire..." className="rounded-xl" />
                </div>
                <Button type="submit" className="w-full rounded-xl">
                  Confirmer
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {!canLoadOrdersApi && (
        <Card className="p-4 rounded-2xl border-amber-500/40 bg-amber-500/10">
          <p className="text-sm font-medium text-foreground">Commandes &amp; retours clients</p>
          <p className="text-sm text-muted-foreground mt-2">
            Connectez-vous avec un compte autorisé afin d’afficher les commandes et les retours.
          </p>
        </Card>
      )}

      <BarcodeScannerDialog open={scanOpen} onOpenChange={setScanOpen} onDecoded={handleDecoded} />

      <Dialog open={resultOpen} onOpenChange={setResultOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">Produit scanné</DialogTitle>
          </DialogHeader>
          {scanHit && (
            <div className="space-y-4">
              <div className="flex gap-3">
                <img
                  src={resolveImage(scanHit.product)}
                  alt=""
                  className="w-16 h-16 rounded-xl object-cover"
                />
                <div className="min-w-0">
                  <p className="font-medium leading-snug">{scanHit.product.name}</p>
                  <p className="text-sm text-muted-foreground">{scanHit.product.brand}</p>
                  <p className="text-lg font-bold mt-1">{formatPrice(scanHit.product.price)}</p>
                  {scanHit.source === "local" && (
                    <p className="text-xs text-muted-foreground mt-1">Stock suivi : {scanHit.product.stock} unités</p>
                  )}
                  {scanHit.source === "api" && (
                    <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">Présent en base boutique, pas encore dans votre suivi magasin.</p>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Quantité à ajouter au stock (0 = consultation uniquement)</Label>
                <Input type="number" min={0} value={scanAddQty} onChange={(e) => setScanAddQty(+e.target.value)} className="rounded-xl" />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-0">
            {scanHit?.source === "local" && (
              <Button className="rounded-xl" onClick={applyLocalStockAdd}>
                Valider
              </Button>
            )}
            {scanHit?.source === "api" && (
              <Button className="rounded-xl" onClick={importApiProduct}>
                Importer &amp; enregistrer le stock
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Tabs defaultValue="stock" className="space-y-6">
        <TabsList className="flex h-auto min-h-11 w-full flex-wrap justify-start gap-1.5 bg-muted p-1.5 rounded-xl border border-border/60 shadow-sm">
          <TabsTrigger value="stock" className="rounded-lg px-4 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            Stock &amp; mouvements
          </TabsTrigger>
          <TabsTrigger value="clients" className="rounded-lg px-4 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            Commandes clients
          </TabsTrigger>
          <TabsTrigger value="fournisseurs" className="rounded-lg px-4 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            Achats fournisseurs
          </TabsTrigger>
          <TabsTrigger value="retours" className="rounded-lg px-4 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            Retours ({canLoadOrdersApi ? pendingReturns.length : "—"})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="stock" className="space-y-6 mt-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="p-5 rounded-2xl border-0 bg-gradient-to-br from-rose-light to-blush hover-lift">
              <p className="text-xs uppercase tracking-wider text-foreground/60 font-medium">Stock total (suivi local)</p>
              <p className="font-serif text-3xl font-bold mt-2">{totalStock} unités</p>
            </Card>
            <Card className="p-5 rounded-2xl border-0 bg-gradient-to-br from-lavender to-rose-light hover-lift">
              <div className="flex items-center gap-2 text-foreground/60">
                <ArrowDownCircle size={14} /> <p className="text-xs uppercase tracking-wider font-medium">Entrées</p>
              </div>
              <p className="font-serif text-3xl font-bold mt-2">+{totalEntrees}</p>
            </Card>
            <Card className="p-5 rounded-2xl border-0 bg-gradient-to-br from-cream to-blush hover-lift">
              <div className="flex items-center gap-2 text-foreground/60">
                <ArrowUpCircle size={14} /> <p className="text-xs uppercase tracking-wider font-medium">Sorties</p>
              </div>
              <p className="font-serif text-3xl font-bold mt-2">−{totalSorties}</p>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6 rounded-2xl border-border/50">
              <h3 className="font-serif text-xl font-semibold mb-4">État du stock</h3>
              <div className="space-y-2 max-h-[500px] overflow-y-auto">
                {displayProducts.map((p) => {
                  const pct = Math.min(100, (p.stock / Math.max(p.seuilAlerte * 3, 1)) * 100);
                  const color = p.stock === 0 ? "bg-destructive" : p.stock <= p.seuilAlerte ? "bg-gold" : "bg-primary";
                  return (
                    <div key={p.id} className="p-3 rounded-xl hover:bg-muted/40 transition-colors">
                      <div className="flex items-center gap-3 mb-2">
                        <img src={resolveImage(p)} alt="" className="w-10 h-10 rounded-lg object-cover" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{p.name}</p>
                          <p className="text-xs text-muted-foreground">
                            Seuil : {p.seuilAlerte}
                            {p.barcode ? ` · ${p.barcode}` : ""}
                          </p>
                        </div>
                        <span className="font-bold text-sm">{p.stock}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                        <div className={`h-full ${color} transition-all`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="p-6 rounded-2xl border-border/50">
              <div className="flex items-center gap-2 mb-4">
                <History size={18} className="text-primary" />
                <h3 className="font-serif text-xl font-semibold">Historique des mouvements</h3>
              </div>
              <div className="space-y-2 max-h-[500px] overflow-y-auto">
                {[...movements].reverse().map((m) => (
                  <div key={m.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/40 transition-colors">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        m.type === "ENTREE" ? "bg-primary/10 text-primary" : m.type === "SORTIE" ? "bg-gold/10 text-gold" : "bg-lavender text-lavender-dark"
                      }`}
                    >
                      {m.type === "ENTREE" ? <ArrowDownCircle size={16} /> : <ArrowUpCircle size={16} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{m.productName}</p>
                      <p className="text-xs text-muted-foreground">
                        {m.motif} · {m.date}
                      </p>
                    </div>
                    <span className={`font-bold text-sm ${m.type === "ENTREE" ? "text-primary" : "text-gold"}`}>
                      {m.type === "ENTREE" ? "+" : "−"}
                      {m.quantity}
                    </span>
                  </div>
                ))}
                {movements.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">Aucun mouvement enregistré</p>}
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="clients" className="mt-6 space-y-4">
          <Card className="p-6 rounded-2xl border-border/50">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <ShoppingCart className="text-primary" size={20} />
                <h3 className="font-serif text-xl font-semibold">Commandes clients (boutique / API)</h3>
              </div>
              {canLoadOrdersApi && (
                <Button type="button" variant="outline" size="sm" className="rounded-xl gap-2" onClick={() => void loadStockApiData()} disabled={apiLoading}>
                  <RefreshCw size={14} className={apiLoading ? "animate-spin" : ""} />
                  Actualiser
                </Button>
              )}
            </div>
            {!canLoadOrdersApi && (
              <p className="text-sm text-muted-foreground">Les commandes API s’affichent après connexion boutique + compte staff (voir l’encadré orange ci-dessus).</p>
            )}
            {canLoadOrdersApi && apiLoading && <p className="text-sm text-muted-foreground">Chargement…</p>}
            {canLoadOrdersApi && !apiLoading && clientOrdersApi.length === 0 && (
              <p className="text-sm text-muted-foreground">Aucune commande en base ou erreur API.</p>
            )}
            {canLoadOrdersApi && clientOrdersApi.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-border/50">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-left">
                    <tr>
                      <th className="p-3 font-medium">N°</th>
                      <th className="p-3 font-medium">Client</th>
                      <th className="p-3 font-medium">Date</th>
                      <th className="p-3 font-medium">Total</th>
                      <th className="p-3 font-medium">Statut</th>
                      <th className="p-3 font-medium">Retour</th>
                      <th className="p-3 font-medium text-right">Détail</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clientOrdersApi.map((o) => {
                      const ret = returnBadgeLabel(o);
                      const pendingReturn = ret === "Retour demandé";
                      return (
                      <tr key={o.id} className={`border-t border-border/40 ${pendingReturn ? "bg-amber-500/15" : ""}`}>
                        <td className="p-3 font-bold">#{o.id}</td>
                        <td className="p-3">
                          <p className="font-medium truncate max-w-[140px]">{o.customer_name}</p>
                          <p className="text-xs text-muted-foreground truncate max-w-[180px]">{o.customer_email}</p>
                        </td>
                        <td className="p-3 text-muted-foreground whitespace-nowrap">{o.created_at.slice(0, 10)}</td>
                        <td className="p-3 font-semibold">{formatPrice(parseFloat(o.total_price))}</td>
                        <td className="p-3">
                          <span className="text-xs font-medium px-2 py-1 rounded-full bg-primary/10">{djangoStatusFr[o.status] ?? o.status}</span>
                        </td>
                        <td className="p-3">
                          {ret ? (
                            <span
                              className={`text-xs font-semibold px-2 py-1 rounded-full ${
                                pendingReturn ? "bg-amber-600 text-white" : "bg-muted text-muted-foreground"
                              }`}
                            >
                              {ret}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          <Link to={`${linkBase}/commandes`}>
                            <Button type="button" variant="ghost" size="sm" className="rounded-lg">
                              Voir
                            </Button>
                          </Link>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-3">
              Traitement complet des statuts : menu{" "}
              <Link to={`${linkBase}/commandes`} className="text-primary underline">
                Commandes
              </Link>
              .
            </p>
          </Card>
        </TabsContent>

        <TabsContent value="fournisseurs" className="mt-6 space-y-4">
          <Card className="p-6 rounded-2xl border-border/50">
            <div className="flex items-center gap-2 mb-4">
              <Truck className="text-primary" size={20} />
              <h3 className="font-serif text-xl font-semibold">Achats produits — fournisseurs &amp; para</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Bons de réception et commandes fournisseurs (saisie magasin). Le stock Django boutique est mis à jour séparément lors des ventes
              clients.
            </p>
            {deliveries.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucun bon enregistré. Créez-en depuis la page Livraisons.</p>
            ) : (
              <ul className="space-y-3">
                {deliveries.map((d) => (
                  <li key={d.id} className="p-4 rounded-xl border border-border/50 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-medium">{d.supplierName}</p>
                      <p className="text-xs text-muted-foreground">
                        {d.date} · {d.statut === "VALIDEE" ? "Validée" : "En attente"} · {d.produits.length} ligne(s)
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-serif font-bold">{formatPrice(d.montantTotal)}</span>
                      <Link to={`${linkBase}/livraisons`}>
                        <Button type="button" size="sm" variant="outline" className="rounded-xl">
                          Ouvrir
                        </Button>
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <Button type="button" className="mt-4 rounded-xl" variant="secondary" asChild>
              <Link to={`${linkBase}/livraisons`}>
                <Package size={16} className="mr-2" />
                Gérer les livraisons fournisseurs
              </Link>
            </Button>
          </Card>
        </TabsContent>

        <TabsContent value="retours" className="mt-6 space-y-4">
          <Card className="p-6 rounded-2xl border-border/50">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <RotateCcw className="text-amber-600" size={20} />
                <h3 className="font-serif text-xl font-semibold">Retours clients (en attente de réception)</h3>
              </div>
              {canLoadOrdersApi && (
                <Button type="button" variant="outline" size="sm" className="rounded-xl gap-2" onClick={() => void loadStockApiData()} disabled={apiLoading}>
                  <RefreshCw size={14} className={apiLoading ? "animate-spin" : ""} />
                  Actualiser
                </Button>
              )}
            </div>
            {!canLoadOrdersApi && (
              <p className="text-sm text-muted-foreground">Même pré-requis que l’onglet Commandes (JWT + utilisateur staff Django).</p>
            )}
            {canLoadOrdersApi && apiLoading && <p className="text-sm text-muted-foreground">Chargement…</p>}
            {canLoadOrdersApi && !apiLoading && pendingReturns.length === 0 && (
              <p className="text-sm text-muted-foreground">Aucun retour client en attente de réception magasin.</p>
            )}
            {canLoadOrdersApi &&
              pendingReturns.map((o) => (
                <div key={o.id} className="mb-4 p-4 rounded-2xl border border-amber-500/30 bg-amber-500/5 space-y-3">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <p className="font-bold">Commande n°{o.id}</p>
                      <p className="text-xs text-muted-foreground">
                        {o.customer_name} · {o.customer_email}
                      </p>
                    </div>
                    <Button type="button" size="sm" className="rounded-xl shrink-0" onClick={() => void onReceiveReturn(o.id)}>
                      Réceptionner le retour (+ stock API)
                    </Button>
                  </div>
                  <p className="text-sm">
                    <span className="font-medium text-foreground">Motif : </span>
                    <span className="text-muted-foreground">{o.return_reason || "—"}</span>
                  </p>
                  <ul className="text-sm space-y-1 border-t border-border/50 pt-2">
                    {o.items.map((it) => (
                      <li key={it.id} className="flex justify-between gap-2">
                        <span className="text-muted-foreground">
                          {it.name} × {it.quantity}
                        </span>
                        <span className="font-medium">+{it.quantity} u. stock</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminStock;

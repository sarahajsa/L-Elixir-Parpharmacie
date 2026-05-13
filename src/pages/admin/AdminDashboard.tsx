import { useAdmin } from "@/context/AdminContext";
import { Card } from "@/components/ui/card";
import { Package, ShoppingCart, AlertTriangle, TrendingUp, Boxes, Users } from "lucide-react";
import { formatPrice } from "@/data/products";

const AdminDashboard = () => {
  const { adminProducts, orders, alerts, suppliers } = useAdmin();

  const stockTotal = adminProducts.reduce((s, p) => s + p.stock, 0);
  const stockFaible = adminProducts.filter((p) => p.stock <= p.seuilAlerte).length;
  const enRupture = adminProducts.filter((p) => p.stock === 0).length;
  const commandesEnAttente = orders.filter((o) => o.statut === "EN_ATTENTE").length;
  const ca = orders.filter((o) => o.statut === "LIVREE").reduce((s, o) => s + o.montantTotal, 0);
  const unreadAlerts = alerts.filter((a) => !a.lue).length;

  const stats = [
    { label: "Chiffre d'affaires", value: formatPrice(ca), icon: TrendingUp, color: "from-rose-light to-blush", iconColor: "text-primary" },
    { label: "Commandes en attente", value: commandesEnAttente, icon: ShoppingCart, color: "from-lavender to-rose-light", iconColor: "text-lavender-dark" },
    { label: "Produits actifs", value: adminProducts.length, icon: Package, color: "from-cream to-rose-light", iconColor: "text-gold" },
    { label: "Total stock", value: stockTotal, icon: Boxes, color: "from-blush to-cream", iconColor: "text-primary" },
    { label: "Alertes stock", value: stockFaible, icon: AlertTriangle, color: "from-rose-light to-lavender", iconColor: "text-destructive" },
    { label: "Fournisseurs", value: suppliers.length, icon: Users, color: "from-lavender to-blush", iconColor: "text-lavender-dark" },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="font-serif text-4xl font-bold text-foreground">Tableau de bord</h1>
        <p className="text-muted-foreground mt-2">Vue d'ensemble de votre parapharmacie</p>
      </div>

      {unreadAlerts > 0 && (
        <Card className="p-4 border-l-4 border-l-destructive bg-destructive/5 flex items-center gap-3 rounded-2xl">
          <AlertTriangle className="text-destructive shrink-0" size={20} />
          <p className="text-sm font-medium">
            <span className="font-bold">{unreadAlerts}</span> alertes nécessitent votre attention
            {enRupture > 0 && <span> · <span className="font-bold">{enRupture}</span> produits en rupture</span>}
          </p>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((s) => (
          <Card key={s.label} className={`p-5 rounded-2xl border-0 hover-lift bg-gradient-to-br ${s.color}`}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-foreground/60 font-medium">{s.label}</p>
                <p className="font-serif text-3xl font-bold text-foreground mt-2">{s.value}</p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-card/70 backdrop-blur flex items-center justify-center">
                <s.icon size={20} className={s.iconColor} />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 rounded-2xl border-border/50">
          <h3 className="font-serif text-xl font-semibold mb-4">Commandes récentes</h3>
          <div className="space-y-3">
            {orders.slice(0, 5).map((o) => (
              <div key={o.id} className="flex items-center justify-between py-3 border-b border-border/30 last:border-0">
                <div>
                  <p className="font-medium text-sm">#{o.id} · {o.clientNom}</p>
                  <p className="text-xs text-muted-foreground">{o.date}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-sm">{formatPrice(o.montantTotal)}</p>
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{o.statut.replace("_", " ")}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border-border/50">
          <h3 className="font-serif text-xl font-semibold mb-4">Produits à réapprovisionner</h3>
          <div className="space-y-3">
            {adminProducts.filter((p) => p.stock <= p.seuilAlerte).slice(0, 5).map((p) => (
              <div key={p.id} className="flex items-center gap-3 py-2 border-b border-border/30 last:border-0">
                <img src={p.image} alt={p.name} className="w-12 h-12 rounded-xl object-cover" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{p.name}</p>
                  <p className="text-xs text-muted-foreground">Seuil : {p.seuilAlerte}</p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${p.stock === 0 ? "bg-destructive/10 text-destructive" : "bg-gold/10 text-gold"}`}>
                  {p.stock} restants
                </span>
              </div>
            ))}
            {adminProducts.filter((p) => p.stock <= p.seuilAlerte).length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-6">Tous les stocks sont à niveau ✨</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;

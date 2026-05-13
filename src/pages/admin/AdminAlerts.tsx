import { useAdmin } from "@/context/AdminContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, ShoppingCart, CreditCard, BellOff, Bell } from "lucide-react";

const iconMap = {
  STOCK_FAIBLE: AlertTriangle,
  COMMANDE_EN_ATTENTE: ShoppingCart,
  PAIEMENT_NON_VALIDE: CreditCard,
};

const colorMap = {
  STOCK_FAIBLE: "from-rose-light to-blush text-destructive",
  COMMANDE_EN_ATTENTE: "from-lavender to-rose-light text-lavender-dark",
  PAIEMENT_NON_VALIDE: "from-cream to-blush text-gold",
};

const AdminAlerts = () => {
  const { alerts, markAlertRead } = useAdmin();
  const unread = alerts.filter((a) => !a.lue);
  const read = alerts.filter((a) => a.lue);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-serif text-4xl font-bold">Centre d'alertes</h1>
        <p className="text-muted-foreground mt-2">{unread.length} alertes non lues sur {alerts.length}</p>
      </div>

      {alerts.length === 0 && (
        <Card className="p-12 rounded-2xl border-border/50 text-center">
          <BellOff size={40} className="mx-auto text-muted-foreground mb-3 opacity-40" />
          <p className="text-muted-foreground">Aucune alerte ✨ Tout est sous contrôle</p>
        </Card>
      )}

      {unread.length > 0 && (
        <div>
          <h2 className="font-serif text-xl font-semibold mb-3 flex items-center gap-2">
            <Bell size={18} className="text-primary" /> Non lues
          </h2>
          <div className="space-y-3">
            {unread.map((a) => {
              const Icon = iconMap[a.type];
              return (
                <Card key={a.id} className={`p-4 rounded-2xl border-0 bg-gradient-to-r ${colorMap[a.type]} flex items-center gap-4`}>
                  <div className="w-11 h-11 rounded-xl bg-card/70 backdrop-blur flex items-center justify-center shrink-0">
                    <Icon size={20} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground">{a.message}</p>
                    <p className="text-xs text-foreground/60 mt-0.5">{a.date} · {a.type.replace(/_/g, " ")}</p>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => markAlertRead(a.id)} className="rounded-xl bg-card/70 hover:bg-card">
                    Marquer comme lue
                  </Button>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {read.length > 0 && (
        <div>
          <h2 className="font-serif text-xl font-semibold mb-3 text-muted-foreground">Lues</h2>
          <div className="space-y-2 opacity-60">
            {read.map((a) => {
              const Icon = iconMap[a.type];
              return (
                <Card key={a.id} className="p-3 rounded-2xl border-border/50 flex items-center gap-3">
                  <Icon size={16} className="text-muted-foreground shrink-0" />
                  <p className="text-sm flex-1">{a.message}</p>
                  <span className="text-xs text-muted-foreground">{a.date}</span>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAlerts;

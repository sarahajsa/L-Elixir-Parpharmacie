import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { type ApiOrder, fetchOrdersApi } from "@/lib/ordersApi";
import { countCompletedOrders, getLoyaltyProgressLabel, getNextOrderCoupons } from "@/lib/coupons";
import { Card } from "@/components/ui/card";
import { Ticket, ShieldCheck } from "lucide-react";

const MyCouponsPage = () => {
  const { isAuthenticated, ready } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchOrdersApi();
      setOrders(list);
    } catch (e) {
      toast({
        title: "Erreur",
        description: e instanceof Error ? e.message : "Impossible de charger vos coupons",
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

  const completedCount = countCompletedOrders(orders);
  const coupons = getNextOrderCoupons(completedCount);
  const progress = getLoyaltyProgressLabel(completedCount);

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 py-10 max-w-3xl">
        <h1 className="text-3xl font-serif font-bold text-foreground mb-2">Mes coupons</h1>
        <p className="text-muted-foreground text-sm mb-6">
          {loading ? "Chargement…" : progress}
        </p>

        <Card className="p-6 rounded-2xl border-border/50 mb-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="text-primary" size={18} />
            <p className="text-sm font-medium text-foreground">Commandes livrées : {completedCount}</p>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Les coupons ci-dessous sont proposés automatiquement au moment du paiement.
          </p>
        </Card>

        {loading ? (
          <p className="text-muted-foreground">Chargement…</p>
        ) : coupons.length === 0 ? (
          <Card className="p-8 rounded-2xl border-border/50 text-center">
            <Ticket className="mx-auto text-muted-foreground mb-2" size={34} />
            <p className="text-foreground font-medium">Aucun coupon disponible pour le moment</p>
            <p className="text-sm text-muted-foreground mt-1">Continuez vos commandes pour débloquer −30%.</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {coupons.map((c) => (
              <Card key={c.kind} className="p-5 rounded-2xl border-border/50">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-serif text-lg font-bold">{c.title}</p>
                    <p className="text-sm text-muted-foreground mt-1">{c.description}</p>
                    <p className="text-xs text-muted-foreground mt-2">
                      Code: <span className="font-semibold text-foreground">{c.code}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-primary">−{c.discountPercent}%</p>
                    {c.freeShipping && <p className="text-xs text-primary mt-1">Livraison gratuite</p>}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default MyCouponsPage;


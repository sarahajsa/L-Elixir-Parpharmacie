import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RotateCcw, RefreshCw, ShoppingCart } from "lucide-react";
import { useAdmin } from "@/context/AdminContext";
import { useAuth } from "@/context/AuthContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { formatPrice } from "@/data/products";
import { confirmReturnReceivedApi, fetchPendingReturnsApi } from "@/lib/ordersApi";
import { getStoredAccessToken } from "@/lib/authApi";

const CLIENT_SITE = "http://localhost:8080/#/connexion";

const StockReturns = () => {
  const { isAdmin } = useAdmin();
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const hasJwt = !!getStoredAccessToken();
  const djangoStaff = user?.is_staff === true;
  const canLoadOrdersApi = hasJwt && djangoStaff;

  const { data: pendingReturns = [], isLoading, isFetching, refetch } = useQuery({
    queryKey: ["pendingReturns"],
    queryFn: fetchPendingReturnsApi,
    enabled: canLoadOrdersApi,
    staleTime: 30_000,
  });

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const onReceiveReturn = async (orderId: number) => {
    if (!confirm("Confirmer que les articles retournés ont bien été reçus au magasin ? Le stock sera mis à jour.")) return;
    try {
      await confirmReturnReceivedApi(orderId);
      toast({ title: "Retour enregistré", description: "Le stock a été mis à jour." });
      await queryClient.invalidateQueries({ queryKey: ["pendingReturns"] });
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
          <h1 className="font-serif text-4xl font-bold">Retours clients</h1>
        </div>
        {canLoadOrdersApi && (
          <Button
            type="button"
            variant="outline"
            className="rounded-xl gap-2"
            onClick={() => void refetch()}
            disabled={isFetching}
          >
            <RefreshCw size={14} className={isFetching ? "animate-spin" : ""} />
            Actualiser
          </Button>
        )}
      </div>

      {!canLoadOrdersApi && (
        <Card className="p-4 rounded-2xl border-amber-500/40 bg-amber-500/10">
          <p className="text-sm font-medium text-foreground">Accès aux retours</p>
          <p className="text-sm text-muted-foreground mt-2">
            {isAdmin && !hasJwt && (
              <>
                Vous utilisez le <strong>panneau magasin</strong> sans être connecté sur la boutique. Ouvrez la{" "}
                <a href={CLIENT_SITE} className="text-primary underline font-medium" target="_blank" rel="noopener noreferrer">
                  page de connexion de la boutique
                </a>{" "}
                et connectez-vous avec un <strong>compte autorisé pour le magasin</strong> (même navigateur), puis revenez ici.
              </>
            )}
            {hasJwt && !djangoStaff && (
              <>
                Ce compte n’a pas les droits pour voir les retours au magasin. Utilisez un compte autorisé par votre responsable, ou demandez
                l’activation du profil « équipe » sur votre fiche utilisateur.
              </>
            )}
            {!isAdmin && !hasJwt && (
              <>
                Connectez-vous sur{" "}
                <a href={CLIENT_SITE} className="text-primary underline" target="_blank" rel="noopener noreferrer">
                  la boutique
                </a>{" "}
                avec un <strong>compte autorisé pour le magasin</strong> pour afficher les demandes de retour.
              </>
            )}
          </p>
        </Card>
      )}

      <Card className="p-6 rounded-2xl border-border/50">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <RotateCcw className="text-amber-600" size={22} />
            <h2 className="font-serif text-xl font-semibold">En attente de réception magasin</h2>
          </div>
          <Button type="button" variant="ghost" size="sm" className="rounded-xl gap-2" asChild>
            <Link to="/commandes">
              <ShoppingCart size={16} />
              Voir toutes les commandes
            </Link>
          </Button>
        </div>

        {!canLoadOrdersApi && (
          <p className="text-sm text-muted-foreground">Les retours s’affichent lorsque vous êtes correctement connecté (voir l’encadré ci-dessus).</p>
        )}
        {canLoadOrdersApi && isLoading && <p className="text-sm text-muted-foreground">Chargement…</p>}
        {canLoadOrdersApi && !isLoading && pendingReturns.length === 0 && (
          <p className="text-sm text-muted-foreground">Aucun retour client en attente de réception magasin.</p>
        )}
        {canLoadOrdersApi &&
          !isLoading &&
          pendingReturns.map((o) => (
            <div key={o.id} className="mb-4 last:mb-0 p-4 rounded-2xl border border-amber-500/30 bg-amber-500/5 space-y-3">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <p className="font-bold">Commande n°{o.id}</p>
                  <p className="text-xs text-muted-foreground">
                    {o.customer_name} · {o.customer_email}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Livrée le {o.delivered_at ? o.delivered_at.slice(0, 10) : "—"} · Total {formatPrice(parseFloat(o.total_price))}
                  </p>
                </div>
                <Button type="button" size="sm" className="rounded-xl shrink-0" onClick={() => void onReceiveReturn(o.id)}>
                  Réceptionner le retour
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
                    <span className="font-medium">+{it.quantity} unités au stock</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
      </Card>
    </div>
  );
};

export default StockReturns;

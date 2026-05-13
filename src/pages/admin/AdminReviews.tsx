import { useCallback, useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  type ApiProductReviewModeration,
  approveProductReviewApi,
  fetchPendingReviewsModerationApi,
  rejectProductReviewApi,
} from "@/lib/reviewsApi";
import { Check, RefreshCw, Star, Trash2 } from "lucide-react";

const AdminReviews = () => {
  const { toast } = useToast();
  const [rows, setRows] = useState<ApiProductReviewModeration[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchPendingReviewsModerationApi();
      setRows(list);
    } catch (e) {
      toast({
        title: "Erreur",
        description: e instanceof Error ? e.message : "Chargement impossible",
        variant: "destructive",
      });
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const approve = async (id: number) => {
    try {
      await approveProductReviewApi(id);
      toast({ title: "Avis publié" });
      await load();
    } catch (e) {
      toast({ title: "Erreur", variant: "destructive", description: String(e) });
    }
  };

  const reject = async (id: number) => {
    if (!confirm("Supprimer définitivement cet avis ?")) return;
    try {
      await rejectProductReviewApi(id);
      toast({ title: "Avis supprimé" });
      await load();
    } catch (e) {
      toast({ title: "Erreur", variant: "destructive", description: String(e) });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-bold">Modération des avis</h1>
          <p className="text-muted-foreground mt-2">Valider ou supprimer les avis clients (achat vérifié côté API)</p>
        </div>
        <Button type="button" variant="outline" className="rounded-xl gap-2" onClick={() => void load()} disabled={loading}>
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Actualiser
        </Button>
      </div>

      <Card className="rounded-2xl border-border/50 p-6">
        {loading && <p className="text-muted-foreground text-sm">Chargement…</p>}
        {!loading && rows.length === 0 && <p className="text-muted-foreground text-sm">Aucun avis en attente.</p>}
        <ul className="space-y-4">
          {rows.map((r) => (
            <li key={r.id} className="p-4 rounded-2xl border border-border/50 bg-card/50 space-y-2">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <p className="font-semibold">{r.product_name}</p>
                  <p className="text-xs text-muted-foreground">{r.user_email}</p>
                </div>
                <div className="flex items-center gap-0.5 text-gold">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star key={i} size={14} className={i < r.rating ? "fill-gold" : "text-border"} />
                  ))}
                </div>
              </div>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{r.comment || "—"}</p>
              <p className="text-[10px] text-muted-foreground">
                {new Date(r.created_at).toLocaleString("fr-FR")}
              </p>
              <div className="flex gap-2 pt-2">
                <Button type="button" size="sm" className="rounded-xl gap-1" onClick={() => void approve(r.id)}>
                  <Check size={14} />
                  Publier
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  className="rounded-xl gap-1"
                  onClick={() => void reject(r.id)}
                >
                  <Trash2 size={14} />
                  Supprimer
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
};

export default AdminReviews;

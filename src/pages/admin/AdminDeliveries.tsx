import { useState } from "react";
import { useAdmin } from "@/context/AdminContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, CheckCircle, Truck, Trash2 } from "lucide-react";
import { formatPrice } from "@/data/products";
import { useToast } from "@/hooks/use-toast";

const AdminDeliveries = () => {
  const { deliveries, suppliers, adminProducts, addDelivery, validateDelivery } = useAdmin();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? 1);
  const [productId, setProductId] = useState(adminProducts[0]?.id ?? 1);
  const [quantite, setQuantite] = useState(0);
  const [prixAchat, setPrixAchat] = useState(0);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quantite <= 0 || prixAchat <= 0) { toast({ title: "Données invalides", variant: "destructive" }); return; }
    const product = adminProducts.find((p) => p.id === productId)!;
    addDelivery({
      supplierId, date: new Date().toISOString().slice(0, 10), statut: "EN_ATTENTE",
      montantTotal: quantite * prixAchat,
      produits: [{ productId, productName: product.name, quantite, prixAchat }],
    });
    toast({ title: "Livraison enregistrée ✨" });
    setOpen(false);
    setQuantite(0);
    setPrixAchat(0);
  };

  const validate = (id: number) => {
    validateDelivery(id);
    toast({ title: "Réception validée ✨", description: "Stock mis à jour" });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-bold">Livraisons fournisseurs</h1>
          <p className="text-muted-foreground mt-2">{deliveries.length} livraisons enregistrées</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button className="rounded-xl"><Plus size={16} className="mr-2" /> Nouvelle livraison</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle className="font-serif text-2xl">Enregistrer livraison</DialogTitle></DialogHeader>
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-2"><Label>Fournisseur</Label>
                <select value={supplierId} onChange={(e) => setSupplierId(+e.target.value)} className="w-full h-10 rounded-xl border border-input px-3 text-sm bg-background">
                  {suppliers.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}
                </select>
              </div>
              <div className="space-y-2"><Label>Produit</Label>
                <select value={productId} onChange={(e) => setProductId(+e.target.value)} className="w-full h-10 rounded-xl border border-input px-3 text-sm bg-background">
                  {adminProducts.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Quantité</Label><Input type="number" value={quantite} onChange={(e) => setQuantite(+e.target.value)} required className="rounded-xl" /></div>
                <div className="space-y-2"><Label>Prix d'achat (DH)</Label><Input type="number" value={prixAchat} onChange={(e) => setPrixAchat(+e.target.value)} required className="rounded-xl" /></div>
              </div>
              <div className="p-3 rounded-xl bg-muted/50 text-sm">Montant total : <span className="font-bold">{formatPrice(quantite * prixAchat)}</span></div>
              <Button type="submit" className="w-full rounded-xl">Enregistrer</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {deliveries.map((d) => (
          <Card key={d.id} className="p-5 rounded-2xl border-border/50 hover-lift">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${d.statut === "VALIDEE" ? "bg-primary/10 text-primary" : "bg-gold/10 text-gold"}`}>
                  <Truck size={18} />
                </div>
                <div>
                  <p className="font-semibold">Livraison #{d.id}</p>
                  <p className="text-xs text-muted-foreground">{d.supplierName} · {d.date}</p>
                </div>
              </div>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${d.statut === "VALIDEE" ? "bg-primary text-primary-foreground" : "bg-gold/10 text-gold"}`}>
                {d.statut === "VALIDEE" ? "Validée" : "En attente"}
              </span>
            </div>
            <div className="space-y-1.5 mb-4">
              {d.produits.map((l, i) => (
                <div key={i} className="flex justify-between text-sm py-1.5 border-b border-border/30 last:border-0">
                  <span>{l.productName} × {l.quantite}</span>
                  <span className="font-medium">{formatPrice(l.quantite * l.prixAchat)}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-border/30">
              <span className="font-serif font-bold">{formatPrice(d.montantTotal)}</span>
              {d.statut === "EN_ATTENTE" && (
                <Button size="sm" className="rounded-xl" onClick={() => validate(d.id)}>
                  <CheckCircle size={14} className="mr-1.5" /> Valider réception
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default AdminDeliveries;

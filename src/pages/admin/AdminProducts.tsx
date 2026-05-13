import { useCallback, useEffect, useMemo, useState } from "react";
import { useAdmin } from "@/context/AdminContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, Search, Package } from "lucide-react";
import { formatPrice, ADMIN_CATEGORY_NAMES, type Product } from "@/data/products";
import { useToast } from "@/hooks/use-toast";
import { createProductApi, deleteProductApi, fetchProductsApi, patchProductImageApi, patchProductImageFromUrlApi, patchProductApi, type ApiProduct } from "@/lib/api";






const emptyForm = {
  name: "",
  brand: "",
  category: "Soin visage",
  price: 0,
  oldPrice: 0,
  image: "",
  barcode: "",
  description: "",
  stock: 0,
  seuilAlerte: 10,
  supplierId: 1,
};

const AdminProducts = () => {
  const { adminProducts, suppliers } = useAdmin();

  const { toast } = useToast();

  const [apiProducts, setApiProducts] = useState<ApiProduct[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "rupture" | "faible">("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);

  // Dans cette version, la persistance stock/produits doit venir de l’API Django.


  useEffect(() => {
    let cancelled = false;
    setProductsLoading(true);
    void (async () => {
      try {
        const list = await fetchProductsApi();
        if (!cancelled) setApiProducts(list);
      } catch (e) {
        if (!cancelled) setApiProducts([]);
        toast({
          title: "Produits (API)",
          description: e instanceof Error ? e.message : "Impossible de charger les produits",
          variant: "destructive",
        });
      } finally {
        if (!cancelled) setProductsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [toast]);

  const catalogue = useMemo(() => {
    if (!apiProducts.length) return [];

    return apiProducts.map((p) => {
      return {
        ...(p as unknown as Product),
        // On garde seulement stock/local seuil pour UI, mais la persistance doit venir de Django.
        stock: typeof (p as any).count_in_stock === "number" ? (p as any).count_in_stock : (p as any).stock ?? 0,
        seuilAlerte: (p as any).seuilAlerte ?? 10,
      };
    });
  }, [apiProducts]);


  const filtered = useMemo(() => {
    return catalogue.filter((p) => {
      const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.brand.toLowerCase().includes(search.toLowerCase());
      if (!matchSearch) return false;
      if (filter === "rupture") return p.stock === 0;
      if (filter === "faible") return p.stock > 0 && p.stock <= p.seuilAlerte;
      return true;
    });
  }, [catalogue, search, filter]);

  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [originalImage, setOriginalImage] = useState<string>("");



  const openAdd = () => {
    setEditing(null);
    setOriginalImage("");
    setForm(emptyForm);
    setPhotoPreview(null);
    setPhotoFile(null);
    setOpen(true);
  };



  const openEdit = (p: typeof adminProducts[0]) => {
    setEditing(p.id);
    setOriginalImage(p.image || "");
    setForm({
      name: p.name,
      brand: p.brand,
      category: p.category,
      price: p.price,
      oldPrice: p.oldPrice ?? 0,
      image: p.image,
      barcode: p.barcode ?? "",
      description: p.description,
      stock: p.stock,
      seuilAlerte: p.seuilAlerte,
      supplierId: p.supplierId ?? 1,
    });
    setPhotoFile(null);
    setPhotoPreview(p.image || null);
    setOpen(true);
  };



  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.price <= 0) {
      toast({ title: "Prix invalide", variant: "destructive" });
      return;
    }

    try {
      const count_in_stock = Math.max(0, Math.floor(form.stock));


      // IMPORTANT: si image est un blob, on ne peut pas l’envoyer comme URL.
      // On va upload uniquement si l’utilisateur a choisi un fichier.
      // On stocke donc le File dans state local (voir photoFile ci-dessous).
      const basePayload = {
        name: form.name,
        brand: form.brand,
        category: form.category,
        price: form.price,
        old_price: form.oldPrice || null,
        description: form.description,
        barcode: form.barcode || null,
        count_in_stock,
        // image: gérée à part si nouveau fichier
      };

      let savedId: number | null = null;

      if (editing) {
        await patchProductApi(editing, basePayload);
        savedId = editing;
        toast({ title: "Produit modifié", description: form.name });
      } else {
        const created = await createProductApi(basePayload);
        savedId = created.id;
        toast({ title: "Produit créé", description: form.name });
      }

      // Upload image fichier si présent
      if (savedId) {
        if (photoFile) {
          await patchProductImageApi(savedId, photoFile);
        } else {
          // Si l'utilisateur a modifié l'URL sans choisir de fichier, on télécharge côté Django.
          const newImage = (form.image || "").trim();
          const original = (originalImage || "").trim();
          if (newImage && newImage !== original) {
            await patchProductImageFromUrlApi(savedId, newImage);
          }
        }
      }


      const list = await fetchProductsApi();
      setApiProducts(list);
      setOpen(false);
    } catch (err) {
      let errorMessage = "Mise à jour impossible";
      
      if (err instanceof Error) {
        // Extraire un message d'erreur plus spécifique
        if (err.message.includes('UnboundLocalError')) {
          errorMessage = "Erreur de traitement des données. Veuillez vérifier que tous les champs sont correctement remplis.";
        } else if (err.message.includes('IntegrityError')) {
          errorMessage = "Ce produit existe déjà ou les données ne sont pas valides.";
        } else if (err.message.includes('ValidationError')) {
          errorMessage = "Données invalides. Veuillez vérifier les champs obligatoires.";
        } else if (err.message.includes('500')) {
          errorMessage = "Erreur serveur. Veuillez réessayer dans quelques instants.";
        } else {
          errorMessage = err.message;
        }
      }
      
      toast({
        title: "Erreur de création/modification",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };


  const onDelete = async (id: number, name: string) => {
    if (!confirm(`Supprimer "${name}" ?`)) return;
    try {
      await deleteProductApi(id);
      toast({ title: "Produit supprimé", description: name });
      const list = await fetchProductsApi();
      setApiProducts(list);
    } catch (e) {
      toast({
        title: "Erreur",
        description: e instanceof Error ? e.message : "Suppression impossible",
        variant: "destructive",
      });
    }
  };


  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-bold">Gestion des produits</h1>
          <p className="text-muted-foreground mt-2">
            {productsLoading ? "Chargement catalogue…" : `${filtered.length} produits dans le catalogue`}
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openAdd} className="rounded-xl">
              <Plus size={16} className="mr-2" /> Ajouter un produit
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl">{editing ? "Modifier le produit" : "Nouveau produit"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={submit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 space-y-2">
                  <Label>Nom du produit</Label>
                  <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="rounded-xl" />
                </div>
                <div className="space-y-2">
                  <Label>Marque</Label>
                  <Input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} required className="rounded-xl" />
                </div>
                <div className="space-y-2">
                  <Label>Catégorie</Label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full h-10 rounded-xl border border-input px-3 text-sm bg-background">
                    {ADMIN_CATEGORY_NAMES.map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Prix (DH)</Label>
                  <Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: +e.target.value })} required className="rounded-xl" />
                </div>
                <div className="space-y-2">
                  <Label>Ancien prix (optionnel)</Label>
                  <Input type="number" value={form.oldPrice} onChange={(e) => setForm({ ...form, oldPrice: +e.target.value })} className="rounded-xl" />
                </div>
                <div className="space-y-2">
                  <Label>Stock initial</Label>
                  <Input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: +e.target.value })} required className="rounded-xl" />
                </div>
                <div className="space-y-2">
                  <Label>Seuil d'alerte</Label>
                  <Input type="number" value={form.seuilAlerte} onChange={(e) => setForm({ ...form, seuilAlerte: +e.target.value })} required className="rounded-xl" />
                </div>
                <div className="space-y-2">
                  <Label>Code-barres (EAN / interne)</Label>
                  <Input
                    value={form.barcode}
                    onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                    placeholder="3337875597187"
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Fournisseur</Label>
                  <select value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: +e.target.value })} className="w-full h-10 rounded-xl border border-input px-3 text-sm bg-background">
                    {suppliers.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}
                  </select>
                </div>
                <div className="col-span-2 space-y-2">
                  <Label>Photo du produit</Label>
                  <Input
                    type="file"
                    accept="image/*"
                    className="rounded-xl cursor-pointer"
onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const url = URL.createObjectURL(file);
                      setPhotoFile(file);
                      setPhotoPreview(url);
                      // garde l’aperçu uniquement
                      setForm((f) => ({ ...f, image: url }));

                    }}
                  />

                  <p className="text-xs text-muted-foreground">Ou saisissez une URL ci-dessous.</p>
                </div>
                <div className="col-span-2 space-y-2">
                  <Label>URL image (optionnel si photo chargée)</Label>
                  <Input
                    value={form.image?.startsWith("blob:") ? "" : form.image}
                    onChange={(e) => setForm({ ...form, image: e.target.value })}
                    placeholder="https://..."
                    className="rounded-xl"
                  />
                </div>
                {(photoPreview || form.image) && (
                  <div className="col-span-2 flex justify-center">
                    <img src={photoPreview || form.image} alt="" className="h-32 rounded-xl object-cover border border-border" />
                  </div>
                )}
                <div className="col-span-2 space-y-2">
                  <Label>Description</Label>
                  <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className="rounded-xl" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)} className="rounded-xl flex-1">Annuler</Button>
                <Button type="submit" className="rounded-xl flex-1">{editing ? "Enregistrer" : "Ajouter"}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="p-4 rounded-2xl border-border/50 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher..." className="pl-9 rounded-xl" />
        </div>
        <div className="flex gap-2">
          {[{ k: "all", l: "Tous" }, { k: "faible", l: "Stock faible" }, { k: "rupture", l: "En rupture" }].map((b) => (
            <Button key={b.k} size="sm" variant={filter === b.k ? "default" : "outline"} onClick={() => setFilter(b.k as typeof filter)} className="rounded-xl">
              {b.l}
            </Button>
          ))}
        </div>
      </Card>

      <Card className="rounded-2xl border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr className="text-left">
                <th className="p-4 font-medium">Produit</th>
                <th className="p-4 font-medium">Catégorie</th>
                <th className="p-4 font-medium">Prix</th>
                <th className="p-4 font-medium">Stock</th>
                <th className="p-4 font-medium">État</th>
                <th className="p-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id} className="border-t border-border/30 hover:bg-muted/30 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <img src={p.image} alt={p.name} className="w-12 h-12 rounded-xl object-cover" />
                      <div>
                        <p className="font-medium">{p.name}</p>
                        <p className="text-xs text-muted-foreground">{p.brand}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-muted-foreground">{p.category}</td>
                  <td className="p-4 font-semibold">{formatPrice(p.price)}</td>
                  <td className="p-4 font-bold">{p.stock}</td>
                  <td className="p-4">
                    {p.stock === 0 ? (
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-destructive/10 text-destructive">Rupture</span>
                    ) : p.stock <= p.seuilAlerte ? (
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-gold/10 text-gold">Faible</span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary">OK</span>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    <div className="inline-flex gap-1">
                      <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg" onClick={() => openEdit(p)}>
                        <Pencil size={14} />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => onDelete(p.id, p.name)}>
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-muted-foreground">
                    <Package size={32} className="mx-auto mb-2 opacity-40" />
                    Aucun produit trouvé
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default AdminProducts;

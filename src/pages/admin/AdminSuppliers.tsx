import { useState } from "react";
import { useAdmin } from "@/context/AdminContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, Mail, Phone, MapPin, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const empty = { nom: "", contact: "", email: "", telephone: "", adresse: "" };

const AdminSuppliers = () => {
  const { suppliers, deliveries, addSupplier, updateSupplier, deleteSupplier } = useAdmin();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState(empty);

  const openAdd = () => { setEditing(null); setForm(empty); setOpen(true); };
  const openEdit = (s: typeof suppliers[0]) => {
    setEditing(s.id);
    setForm({ nom: s.nom, contact: s.contact, email: s.email, telephone: s.telephone, adresse: s.adresse });
    setOpen(true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) { updateSupplier(editing, form); toast({ title: "Fournisseur modifié ✨" }); }
    else { addSupplier(form); toast({ title: "Fournisseur ajouté ✨" }); }
    setOpen(false);
  };

  const onDelete = (id: number, nom: string) => {
    const hasActive = deliveries.some((d) => d.supplierId === id && d.statut === "EN_ATTENTE");
    if (hasActive) { toast({ title: "Impossible de supprimer", description: "Livraisons actives associées", variant: "destructive" }); return; }
    if (confirm(`Supprimer "${nom}" ?`)) { deleteSupplier(id); toast({ title: "Fournisseur supprimé" }); }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-bold">Fournisseurs</h1>
          <p className="text-muted-foreground mt-2">{suppliers.length} partenaires actifs</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button onClick={openAdd} className="rounded-xl"><Plus size={16} className="mr-2" /> Ajouter</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle className="font-serif text-2xl">{editing ? "Modifier" : "Nouveau"} fournisseur</DialogTitle></DialogHeader>
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-2"><Label>Nom de l'entreprise</Label><Input value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} required className="rounded-xl" /></div>
              <div className="space-y-2"><Label>Personne de contact</Label><Input value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} required className="rounded-xl" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required className="rounded-xl" /></div>
                <div className="space-y-2"><Label>Téléphone</Label><Input value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} required className="rounded-xl" /></div>
              </div>
              <div className="space-y-2"><Label>Adresse</Label><Input value={form.adresse} onChange={(e) => setForm({ ...form, adresse: e.target.value })} required className="rounded-xl" /></div>
              <Button type="submit" className="w-full rounded-xl">{editing ? "Enregistrer" : "Ajouter"}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {suppliers.map((s) => (
          <Card key={s.id} className="p-5 rounded-2xl border-border/50 hover-lift">
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl gradient-pink flex items-center justify-center">
                <User size={20} className="text-primary" />
              </div>
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg" onClick={() => openEdit(s)}><Pencil size={14} /></Button>
                <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg text-destructive hover:bg-destructive/10" onClick={() => onDelete(s.id, s.nom)}><Trash2 size={14} /></Button>
              </div>
            </div>
            <h3 className="font-serif text-lg font-semibold">{s.nom}</h3>
            <p className="text-sm text-muted-foreground mb-3">{s.contact}</p>
            <div className="space-y-2 text-xs text-muted-foreground">
              <p className="flex items-center gap-2"><Mail size={12} className="text-primary" /> {s.email}</p>
              <p className="flex items-center gap-2"><Phone size={12} className="text-primary" /> {s.telephone}</p>
              <p className="flex items-center gap-2"><MapPin size={12} className="text-primary" /> {s.adresse}</p>
            </div>
            <div className="mt-4 pt-4 border-t border-border/30">
              <p className="text-xs text-muted-foreground">Livraisons : <span className="font-semibold text-foreground">{deliveries.filter((d) => d.supplierId === s.id).length}</span></p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default AdminSuppliers;

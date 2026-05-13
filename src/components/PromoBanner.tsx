import { Truck, Shield, Leaf, Gift } from "lucide-react";

const features = [
  { icon: Truck, title: "Livraison rapide", desc: "Partout en Algérie" },
  { icon: Shield, title: "Paiement sécurisé", desc: "100% confiance" },
  { icon: Leaf, title: "Produits naturels", desc: "Formules clean" },
  { icon: Gift, title: "Offres exclusives", desc: "Chaque semaine" },
];

const PromoBanner = () => {
  return (
    <section className="bg-muted/30">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {features.map((f) => (
            <div key={f.title} className="text-center">
              <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                <f.icon size={22} />
              </div>
              <h3 className="font-medium text-foreground text-sm mb-1">{f.title}</h3>
              <p className="text-xs text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default PromoBanner;

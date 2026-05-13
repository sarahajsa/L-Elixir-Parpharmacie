import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const ShippingPage = () => {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 py-10 max-w-3xl">
        <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground mb-4">Livraison</h1>

        <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
          <p>
            Nous livrons au Maroc. Les délais dépendent de votre ville et du transporteur (souvent 24–48h en grandes
            villes, plus ailleurs).
          </p>
          <p>
            Les frais de livraison sont affichés au moment du paiement. Une livraison gratuite peut s’appliquer à partir
            d’un certain montant (selon promo du moment).
          </p>
          <p>
            Après expédition, vous recevez un suivi (SMS/email) si disponible. En cas de problème, contactez le support.
          </p>
        </div>

        <div className="mt-8 flex gap-3">
          <Link to="/faq">
            <Button variant="outline" className="rounded-full border-primary/30">
              Retour FAQ
            </Button>
          </Link>
          <Link to="/boutique">
            <Button className="rounded-full">Aller à la boutique</Button>
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ShippingPage;


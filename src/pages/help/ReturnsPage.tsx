import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const ReturnsPage = () => {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 py-10 max-w-3xl">
        <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground mb-4">Retours</h1>

        <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
          <p>
            Par mesure d’hygiène, certains produits ouverts ne peuvent pas être repris. Les conditions exactes dépendent
            du type de produit et de l’état (scellé / non ouvert).
          </p>
          <p>
            Pour demander un retour, contactez-nous avec votre numéro de commande. Si le retour est accepté, nous vous
            indiquerons la procédure et les délais de traitement.
          </p>
          <p>
            Les remboursements sont effectués selon le moyen de paiement initial, après réception et vérification.
          </p>
        </div>

        <div className="mt-8 flex gap-3">
          <Link to="/faq">
            <Button variant="outline" className="rounded-full border-primary/30">
              Retour FAQ
            </Button>
          </Link>
          <Link to="/mes-commandes">
            <Button className="rounded-full">Mes commandes</Button>
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ReturnsPage;


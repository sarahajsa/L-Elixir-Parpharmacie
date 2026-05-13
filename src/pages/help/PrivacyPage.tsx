import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const PrivacyPage = () => {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 py-10 max-w-3xl">
        <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground mb-4">Politique de confidentialité</h1>

        <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
          <p>
            Nous collectons les informations nécessaires au fonctionnement du site (création de compte, commande, livraison,
            paiement, support).
          </p>
          <p>
            Vos données sont utilisées pour traiter vos commandes, améliorer l’expérience utilisateur et respecter nos
            obligations légales. Nous ne vendons pas vos données.
          </p>
          <p>
            Vous pouvez demander l’accès, la rectification ou la suppression de vos données selon la réglementation en vigueur.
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

export default PrivacyPage;

